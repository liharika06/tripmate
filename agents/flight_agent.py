"""Agent 2: Flight Research Agent.

Queries AviationStack API for verified flight schedule records.
STRICT RULE: Never invent airlines, flight numbers, availability, or prices.
"""

from __future__ import annotations

from typing import Any

from app.agents.state import TripMateState
from app.schemas import FlightOption, FlightResults
from app.services.aviation_service import AviationService, AviationServiceError


def flight_research_agent(state: TripMateState) -> dict[str, Any]:
    """LangGraph node for Agent 2: retrieve verified flight data from AviationStack."""
    parsed = state.get("parsed_details") or {}
    trace = list(state.get("agent_trace") or [])
    errors = list(state.get("errors") or [])

    destination = parsed.get("destination") or ""
    departure_city = parsed.get("departure_city")

    if not destination:
        result = FlightResults(
            status="skipped",
            message="Flight lookup skipped because no destination was provided.",
        )
        trace.append(
            {
                "agent": "Flight Research Agent",
                "status": "skipped",
                "summary": "Skipped (missing destination).",
            }
        )
        return {"flights": result.model_dump(), "agent_trace": trace}

    service = AviationService()
    if not service.is_configured:
        result = FlightResults(
            status="unavailable",
            message=(
                "Live flight data is currently unavailable because AVIATIONSTACK_API_KEY is not configured. "
                "Add your AviationStack key to `.env` to fetch verified flight schedules. "
                "TripMate AI never displays fabricated flights or prices."
            ),
            flights=[],
        )
        trace.append(
            {
                "agent": "Flight Research Agent",
                "status": "warning",
                "summary": "AVIATIONSTACK_API_KEY missing; no fabricated flight data shown.",
            }
        )
        return {"flights": result.model_dump(), "agent_trace": trace}

    try:
        raw_flights, message = service.search_flights(
            departure_city=departure_city,
            destination=destination,
            limit=5,
        )
        flights = [FlightOption(**item) for item in raw_flights]
        status = "partial" if flights else "unavailable"
        result = FlightResults(
            status=status,
            message=message,
            flights=flights,
        )
        trace.append(
            {
                "agent": "Flight Research Agent",
                "status": "completed" if flights else "warning",
                "summary": (
                    f"Retrieved {len(flights)} verified schedule record(s) (fares not supplied by API)."
                    if flights
                    else "API responded with no matching live flights."
                ),
            }
        )
    except AviationServiceError as exc:
        errors.append(f"Flight API: {exc}")
        result = FlightResults(
            status="error",
            message=f"{exc} No fabricated flight prices or schedules are shown.",
            flights=[],
        )
        trace.append(
            {
                "agent": "Flight Research Agent",
                "status": "error",
                "summary": str(exc),
            }
        )

    return {
        "flights": result.model_dump(),
        "errors": errors,
        "agent_trace": trace,
    }
