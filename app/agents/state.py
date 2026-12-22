"""Shared LangGraph workflow state definition for TripMate AI."""

from __future__ import annotations

from typing import Any, Annotated, TypedDict

from langgraph.graph.message import add_messages


class TripMateState(TypedDict, total=False):
    """State object passed between all 6 TripMate AI agents."""

    # Conversation memory (managed by LangGraph's add_messages reducer).
    messages: Annotated[list[Any], add_messages]

    # Request metadata.
    thread_id: str
    storage_mode: str
    raw_input: dict[str, Any]

    # Outputs produced sequentially by each specialised agent.
    parsed_details: dict[str, Any]
    flights: dict[str, Any]
    hotels: dict[str, Any]
    itinerary: list[dict[str, Any]]
    attractions: list[dict[str, Any]]
    food_recommendations: list[dict[str, Any]]
    budget: dict[str, Any]
    final_recommendation: str
    travel_tips: list[str]

    # Workflow diagnostics & routing control.
    is_valid: bool
    status: str
    errors: list[str]
    agent_trace: list[dict[str, str]]
    metadata: dict[str, Any]
