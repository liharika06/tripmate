"""Agent 6: Final Recommendation Agent.

Synthesises the outputs from all previous agents into a cohesive, practical,
personalised final recommendation and actionable travel tips list.
"""

from __future__ import annotations

import logging
from typing import Any

from app.agents.state import TripMateState
from app.services.groq_service import GroqService, GroqServiceError

logger = logging.getLogger(__name__)


def _fallback_recommendation(
    parsed: dict[str, Any],
    budget: dict[str, Any],
    flights: dict[str, Any],
    hotels: dict[str, Any],
) -> tuple[str, list[str]]:
    dest = parsed.get("destination") or "your destination"
    days = parsed.get("num_days") or 3
    travelers = parsed.get("travelers") or 1
    prefs = ", ".join(parsed.get("preferences") or []) or "sightseeing and local food"
    total = budget.get("total_estimated_inr") or 0

    summary_parts = [
        f"Your {days}-day trip plan to {dest} for {travelers} traveller(s) focuses on {prefs}.",
        f"The planning estimate totals approximately ₹{total:,.0f} (not a live booking quote).",
    ]
    if not budget.get("within_budget", True) and budget.get("warning_message"):
        summary_parts.append(f"Budget alert: {budget['warning_message']}")
    if flights.get("status") != "available":
        summary_parts.append(
            "Flight fares were not verified via AviationStack — compare airlines directly before booking."
        )
    if hotels.get("status") == "researched":
        summary_parts.append(
            "Hotel suggestions are drawn from web research; verify real-time availability and cancellation policies."
        )
    else:
        summary_parts.append(
            "Live hotel research is currently unavailable; configure TAVILY_API_KEY in `.env` for web-sourced stay options."
        )

    tips = [
        "Carry a valid government photo ID and digital + printed copies of bookings.",
        "Confirm live flight prices, baggage allowances, and hotel availability on official platforms.",
        "Check local weather forecasts 5 days before departure and pack accordingly.",
        "Start popular outdoor or sunset spots early to beat crowds and harsh afternoon heat.",
        "Keep a small amount of cash for local markets, autos, and street food alongside UPI.",
    ]
    if not budget.get("within_budget", True):
        tips.insert(
            0,
            "Save money by choosing overnight trains/buses, shared scooters/local transit, and homestays or hostels.",
        )

    return " ".join(summary_parts), tips


def final_recommendation_agent(state: TripMateState) -> dict[str, Any]:
    """LangGraph node for Agent 6: combine all agent outputs into final advice."""
    parsed = state.get("parsed_details") or {}
    flights = state.get("flights") or {}
    hotels = state.get("hotels") or {}
    itinerary = state.get("itinerary") or []
    budget = state.get("budget") or {}
    trace = list(state.get("agent_trace") or [])
    errors = list(state.get("errors") or [])

    groq = GroqService()
    if not groq.is_configured:
        summary, tips = _fallback_recommendation(parsed, budget, flights, hotels)
        trace.append(
            {
                "agent": "Final Recommendation Agent",
                "status": "completed",
                "summary": "Compiled final summary and practical travel tips (template mode).",
            }
        )
        return {
            "final_recommendation": summary,
            "travel_tips": tips,
            "status": "completed",
            "agent_trace": trace,
        }

    system_prompt = (
        "You are Agent 6 (Final Recommendation Agent) in TripMate AI. "
        "Synthesise outputs from all 5 preceding agents into warm, clear, practical travel advice.\n"
        "Respond strictly with JSON:\n"
        '{"final_recommendation": "Concise 2-4 sentence executive overview personalised to the traveller.", '
        '"travel_tips": ["Tip 1", "Tip 2", "Tip 3", "Tip 4", "Tip 5", "Tip 6"]}\n'
        "Rules:\n"
        "- Never invent flight prices or confirm live hotel availability.\n"
        "- If estimated cost exceeds the user's budget, explicitly address it and offer practical savings tips.\n"
        "- Keep tips specific to the destination and travel preferences."
    )
    user_prompt = (
        f"Trip Summary: {parsed}\n"
        f"Flight Status: {flights.get('status')} — {flights.get('message')}\n"
        f"Hotel Status: {hotels.get('status')} — {len(hotels.get('hotels') or [])} option(s) researched.\n"
        f"Itinerary Days Planned: {len(itinerary)}\n"
        f"Budget Summary: Total ₹{budget.get('total_estimated_inr', 0):,.0f}, "
        f"User Budget: {budget.get('user_budget_inr')}, "
        f"Within Budget: {budget.get('within_budget')}, "
        f"Warning: {budget.get('warning_message')}"
    )

    try:
        data = groq.generate_json(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=0.4,
            max_tokens=1000,
        )
        summary = str(data.get("final_recommendation") or "").strip()
        tips = [str(t).strip() for t in (data.get("travel_tips") or []) if str(t).strip()][:8]
        if not summary or not tips:
            fb_summary, fb_tips = _fallback_recommendation(parsed, budget, flights, hotels)
            summary = summary or fb_summary
            tips = tips or fb_tips

        trace.append(
            {
                "agent": "Final Recommendation Agent",
                "status": "completed",
                "summary": "Synthesised personalised AI summary and destination-specific tips.",
            }
        )
        return {
            "final_recommendation": summary,
            "travel_tips": tips,
            "status": "completed",
            "agent_trace": trace,
        }
    except GroqServiceError as exc:
        errors.append(f"Final Recommendation LLM: {exc}")
        summary, tips = _fallback_recommendation(parsed, budget, flights, hotels)
        trace.append(
            {
                "agent": "Final Recommendation Agent",
                "status": "warning",
                "summary": f"{exc} Used structured summary fallback.",
            }
        )
        return {
            "final_recommendation": summary,
            "travel_tips": tips,
            "status": "completed",
            "errors": errors,
            "agent_trace": trace,
        }
