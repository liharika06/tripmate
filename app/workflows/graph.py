"""LangGraph multi-agent workflow orchestrator for TripMate AI.

Coordinates all 6 specialised agents over a shared TripMateState:
1. Travel Request Analysis Agent  (validates & extracts structured request)
   └── conditional edge: stop early if validation fails
2. Flight Research Agent          (AviationStack API — no fake prices)
3. Hotel Research Agent           (Tavily search — unverified availability labeled)
4. Itinerary Planning Agent       (Groq LLM via LangChain)
5. Budget Estimation Agent        (deterministic INR breakdown + over-budget warning)
6. Final Recommendation Agent     (synthesis & practical travel tips)

Uses PostgreSQL checkpointing when configured (with MemorySaver fallback) so
conversations persist under unique `thread_id` values for follow-up chat.
"""

from __future__ import annotations

import json
import logging
from collections.abc import Iterator
from typing import Any, Literal

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
from langgraph.graph import END, START, StateGraph

from app.agents.budget_agent import budget_estimation_agent
from app.agents.flight_agent import flight_research_agent
from app.agents.hotel_agent import hotel_research_agent
from app.agents.itinerary_agent import itinerary_planning_agent
from app.agents.recommendation_agent import final_recommendation_agent
from app.agents.state import TripMateState
from app.agents.travel_agent import travel_request_analysis_agent
from app.database.db import checkpoint_manager, generate_thread_id
from app.schemas import (
    BudgetBreakdown,
    FlightResults,
    HotelResults,
    ParsedTravelDetails,
    TravelPlanRequest,
    TravelPlanResponse,
)
from app.services.groq_service import GroqService, GroqServiceError

logger = logging.getLogger(__name__)


def _route_after_analysis(state: TripMateState) -> Literal["flight_research", "end"]:
    """Conditional router: proceed to research agents only if input is valid."""
    if state.get("is_valid", False):
        return "flight_research"
    return "end"


def build_travel_graph() -> Any:
    """Construct and compile the TripMate AI LangGraph StateGraph."""
    checkpoint_manager.initialize()

    workflow = StateGraph(TripMateState)

    workflow.add_node("travel_analysis", travel_request_analysis_agent)
    workflow.add_node("flight_research", flight_research_agent)
    workflow.add_node("hotel_research", hotel_research_agent)
    workflow.add_node("itinerary_planning", itinerary_planning_agent)
    workflow.add_node("budget_estimation", budget_estimation_agent)
    workflow.add_node("final_recommendation", final_recommendation_agent)

    workflow.add_edge(START, "travel_analysis")
    workflow.add_conditional_edges(
        "travel_analysis",
        _route_after_analysis,
        {
            "flight_research": "flight_research",
            "end": END,
        },
    )
    workflow.add_edge("flight_research", "hotel_research")
    workflow.add_edge("hotel_research", "itinerary_planning")
    workflow.add_edge("itinerary_planning", "budget_estimation")
    workflow.add_edge("budget_estimation", "final_recommendation")
    workflow.add_edge("final_recommendation", END)

    return workflow.compile(checkpointer=checkpoint_manager.checkpointer)


# Lazily compiled graph instance so checkpointer initialization happens cleanly.
_compiled_graph: Any = None


def get_travel_graph() -> Any:
    global _compiled_graph
    if _compiled_graph is None:
        _compiled_graph = build_travel_graph()
    return _compiled_graph


def reset_graph_cache() -> None:
    """Reset the compiled graph (handy in unit tests)."""
    global _compiled_graph
    _compiled_graph = None


def run_travel_plan_workflow(request: TravelPlanRequest) -> TravelPlanResponse:
    """Execute the full 6-agent LangGraph workflow for a travel planning request."""
    graph = get_travel_graph()
    thread_id = request.thread_id or generate_thread_id()

    raw_input = request.model_dump(mode="json")
    human_summary = (
        request.natural_language_request
        or f"Plan a trip to {request.destination} for {request.travelers or 1} traveller(s)."
    )

    initial_state: TripMateState = {
        "messages": [HumanMessage(content=human_summary)],
        "thread_id": thread_id,
        "storage_mode": checkpoint_manager.storage_mode,
        "raw_input": raw_input,
        "errors": [],
        "agent_trace": [],
        "metadata": {},
    }

    config = {"configurable": {"thread_id": thread_id}}
    result_state: dict[str, Any] = graph.invoke(initial_state, config=config)

    parsed = ParsedTravelDetails(**(result_state.get("parsed_details") or {}))
    flights = FlightResults(
        **(
            result_state.get("flights")
            or {
                "status": "skipped",
                "message": "Flight research was not executed due to validation errors.",
            }
        )
    )
    hotels = HotelResults(
        **(
            result_state.get("hotels")
            or {
                "status": "unavailable",
                "message": "Hotel research was not executed due to validation errors.",
            }
        )
    )
    budget = BudgetBreakdown(**(result_state.get("budget") or {}))

    status = result_state.get("status") or ("completed" if parsed.is_valid else "validation_error")
    final_rec = result_state.get("final_recommendation") or (
        "Please fix the highlighted travel request details and try again."
        if status == "validation_error"
        else ""
    )

    # Save the assistant's executive summary into the thread history for /api/chat continuity.
    try:
        graph.update_state(
            config,
            {"messages": [AIMessage(content=final_rec)]},
        )
    except Exception as exc:
        logger.debug("Non-fatal checkpoint message append failure: %s", exc)

    return TravelPlanResponse(
        thread_id=thread_id,
        status=status if status in ("completed", "validation_error", "error") else "completed",
        storage_mode=checkpoint_manager.storage_mode,
        request_summary=parsed,
        flights=flights,
        hotels=hotels,
        itinerary=result_state.get("itinerary") or [],
        attractions=result_state.get("attractions") or [],
        food_recommendations=result_state.get("food_recommendations") or [],
        budget=budget,
        final_recommendation=final_rec,
        travel_tips=result_state.get("travel_tips") or [],
        errors=result_state.get("errors") or [],
        agent_trace=result_state.get("agent_trace") or [],
        metadata=result_state.get("metadata") or {},
    )


def _build_response_from_state(thread_id: str, result_state: dict[str, Any]) -> TravelPlanResponse:
    """Assemble a TravelPlanResponse from a completed LangGraph state dict."""
    parsed = ParsedTravelDetails(**(result_state.get("parsed_details") or {}))
    flights = FlightResults(
        **(
            result_state.get("flights")
            or {
                "status": "skipped",
                "message": "Flight research was not executed due to validation errors.",
            }
        )
    )
    hotels = HotelResults(
        **(
            result_state.get("hotels")
            or {
                "status": "unavailable",
                "message": "Hotel research was not executed due to validation errors.",
            }
        )
    )
    budget = BudgetBreakdown(**(result_state.get("budget") or {}))

    status = result_state.get("status") or ("completed" if parsed.is_valid else "validation_error")
    final_rec = result_state.get("final_recommendation") or (
        "Please fix the highlighted travel request details and try again."
        if status == "validation_error"
        else ""
    )

    return TravelPlanResponse(
        thread_id=thread_id,
        status=status if status in ("completed", "validation_error", "error") else "completed",
        storage_mode=checkpoint_manager.storage_mode,
        request_summary=parsed,
        flights=flights,
        hotels=hotels,
        itinerary=result_state.get("itinerary") or [],
        attractions=result_state.get("attractions") or [],
        food_recommendations=result_state.get("food_recommendations") or [],
        budget=budget,
        final_recommendation=final_rec,
        travel_tips=result_state.get("travel_tips") or [],
        errors=result_state.get("errors") or [],
        agent_trace=result_state.get("agent_trace") or [],
        metadata=result_state.get("metadata") or {},
    )


def stream_travel_plan_workflow(request: TravelPlanRequest) -> Iterator[str]:
    """Yield Server-Sent Events (SSE) as each LangGraph agent node finishes."""
    graph = get_travel_graph()
    thread_id = request.thread_id or generate_thread_id()

    raw_input = request.model_dump(mode="json")
    human_summary = (
        request.natural_language_request
        or f"Plan a trip to {request.destination} for {request.travelers or 1} traveller(s)."
    )
    initial_state: TripMateState = {
        "messages": [HumanMessage(content=human_summary)],
        "thread_id": thread_id,
        "storage_mode": checkpoint_manager.storage_mode,
        "raw_input": raw_input,
        "errors": [],
        "agent_trace": [],
        "metadata": {},
    }
    config = {"configurable": {"thread_id": thread_id}}

    yield f"data: {json.dumps({'type': 'start', 'thread_id': thread_id, 'storage_mode': checkpoint_manager.storage_mode})}\n\n"

    node_order = [
        "travel_analysis",
        "flight_research",
        "hotel_research",
        "itinerary_planning",
        "budget_estimation",
        "final_recommendation",
    ]
    accumulated: dict[str, Any] = dict(initial_state)

    for event in graph.stream(initial_state, config=config, stream_mode="updates"):
        if not isinstance(event, dict):
            continue
        for node_name, node_update in event.items():
            if not isinstance(node_update, dict):
                continue
            accumulated.update(node_update)
            latest_trace = (node_update.get("agent_trace") or [None])[-1]
            step_index = node_order.index(node_name) + 1 if node_name in node_order else 0
            yield f"data: {json.dumps({'type': 'agent_update', 'node': node_name, 'step': step_index, 'total_steps': len(node_order), 'trace': latest_trace})}\n\n"

    response = _build_response_from_state(thread_id, accumulated)
    try:
        graph.update_state(config, {"messages": [AIMessage(content=response.final_recommendation)]})
    except Exception as exc:
        logger.debug("Non-fatal checkpoint message append failure: %s", exc)

    yield f"data: {json.dumps({'type': 'complete', 'result': response.model_dump(mode='json')})}\n\n"


def get_thread_state(thread_id: str) -> dict[str, Any] | None:
    """Load saved conversation messages and plan summary for a given thread_id."""
    graph = get_travel_graph()
    config = {"configurable": {"thread_id": thread_id}}
    try:
        snapshot = graph.get_state(config)
        if not snapshot or not snapshot.values:
            return None
        values = dict(snapshot.values)
        messages: list[dict[str, str]] = []
        for msg in values.get("messages") or []:
            role = "assistant" if isinstance(msg, AIMessage) else "user"
            content = str(getattr(msg, "content", "") or "")
            if content:
                messages.append({"role": role, "content": content})
        return {
            "thread_id": thread_id,
            "storage_mode": checkpoint_manager.storage_mode,
            "messages": messages,
            "plan": _build_response_from_state(thread_id, values).model_dump(mode="json")
            if values.get("parsed_details")
            else None,
        }
    except Exception as exc:
        logger.warning("Could not load thread state for %s: %s", thread_id, exc)
        return None


def continue_travel_chat(thread_id: str, message: str) -> dict[str, Any]:
    """Continue a saved travel planning conversation using LangGraph checkpointed state."""
    graph = get_travel_graph()
    config = {"configurable": {"thread_id": thread_id}}

    prior_values: dict[str, Any] = {}
    try:
        snapshot = graph.get_state(config)
        if snapshot and snapshot.values:
            prior_values = dict(snapshot.values)
    except Exception as exc:
        logger.warning("Could not load thread state for %s: %s", thread_id, exc)

    parsed = prior_values.get("parsed_details") or {}
    budget = prior_values.get("budget") or {}
    itinerary = prior_values.get("itinerary") or []
    prior_messages: list[BaseMessage] = list(prior_values.get("messages") or [])

    groq = GroqService()
    if not groq.is_configured:
        dest = parsed.get("destination") or "your trip"
        reply = (
            f"I received your follow-up question about {dest}: \"{message}\". "
            "To enable live conversational AI replies, please add `GROQ_API_KEY` to your `.env` file and restart the server."
        )
        source = "configuration_notice"
        error = "GROQ_API_KEY is not configured."
    else:
        context_block = (
            f"Saved trip destination: {parsed.get('destination') or 'Not set yet'}\n"
            f"Duration: {parsed.get('num_days') or 'Unknown'} day(s)\n"
            f"Travellers: {parsed.get('travelers') or 'Unknown'}\n"
            f"User Budget: {parsed.get('budget_inr') or 'Unspecified'} INR\n"
            f"Estimated Total: {budget.get('total_estimated_inr') or 'N/A'} INR "
            f"(Within budget: {budget.get('within_budget', True)})\n"
            f"Preferences: {', '.join(parsed.get('preferences') or []) or 'General'}\n"
            f"Itinerary days available: {len(itinerary)}"
        )
        system = SystemMessage(
            content=(
                "You are TripMate AI, a friendly, concise travel planning assistant continuing an existing "
                "travel conversation.\n"
                "Rules:\n"
                "- Answer strictly using the saved trip context and general travel knowledge.\n"
                "- Never invent live flight prices or confirm live hotel availability.\n"
                "- Keep replies well-structured, practical, and easy to scan.\n\n"
                f"Active Trip Context:\n{context_block}"
            )
        )
        recent_history = prior_messages[-8:]
        messages: list[BaseMessage] = [system, *recent_history, HumanMessage(content=message)]

        try:
            reply = groq.generate_from_messages(messages, temperature=0.45, max_tokens=1000)
            source = "groq_llm"
            error = None
        except GroqServiceError as exc:
            reply = f"I ran into an issue contacting the AI model: {exc}"
            source = "error_fallback"
            error = str(exc)

    # Persist the exchange back into the LangGraph checkpoint for this thread.
    try:
        graph.update_state(
            config,
            {"messages": [HumanMessage(content=message), AIMessage(content=reply)]},
        )
    except Exception as exc:
        logger.debug("Non-fatal checkpoint update error in chat: %s", exc)

    return {
        "thread_id": thread_id,
        "reply": reply,
        "storage_mode": checkpoint_manager.storage_mode,
        "source": source,
        "error": error,
    }
