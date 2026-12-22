"""Agent 3: Hotel Research Agent.

Uses Tavily web search to research accommodation options matching the user's
destination and budget. Always distinguishes web-researched results from
verified live room availability.
"""

from __future__ import annotations

import logging
import re
from typing import Any

from app.agents.state import TripMateState
from app.schemas import HotelOption, HotelResults
from app.services.groq_service import GroqService, GroqServiceError
from app.services.tavily_service import TavilyService, TavilyServiceError

logger = logging.getLogger(__name__)


def _infer_budget_tier(budget_inr: float | None, num_days: int, travelers: int) -> str:
    if not budget_inr or num_days <= 0 or travelers <= 0:
        return "mid-range"
    per_person_per_day = budget_inr / (num_days * travelers)
    if per_person_per_day < 3000:
        return "budget-friendly"
    if per_person_per_day < 7500:
        return "mid-range"
    return "boutique and luxury"


def _extract_price_hint(text: str) -> str | None:
    match = re.search(r"(?:₹|rs\.?\s*|inr\s*)(\d[\d,]{2,6})", text, flags=re.IGNORECASE)
    if match:
        return f"Mentioned ~₹{match.group(1)} (unverified web snippet)"
    return None


def _summarize_with_groq(
    destination: str,
    tier: str,
    raw_results: list[dict[str, Any]],
) -> list[HotelOption]:
    """Use Groq to organize ONLY hotels actually present in Tavily results."""
    groq = GroqService()
    if not groq.is_configured or not raw_results:
        return []

    snippets = "\n\n".join(
        f"Source {i + 1}:\nTitle: {r['title']}\nURL: {r.get('url') or ''}\nSnippet: {r['content'][:600]}"
        for i, r in enumerate(raw_results[:6])
    )
    system_prompt = (
        "You are Agent 3 (Hotel Research Agent) in TripMate AI. "
        "Extract up to 5 real accommodation options STRICTLY from the Tavily web search snippets provided.\n"
        "Return JSON: "
        '{"hotels": [{"name": string, "location": string|null, "description": string, '
        '"estimated_price_note": string|null, "source_url": string|null, "category": string|null}]}.\n'
        "STRICT RULES:\n"
        "- Do NOT invent hotels, addresses, ratings, or prices not present in the snippets.\n"
        "- Set estimated_price_note to null if no price appears in the snippet.\n"
        "- Never claim a room is currently available for booking."
    )
    user_prompt = f"Destination: {destination}\nTarget Tier: {tier}\n\nSearch Results:\n{snippets}"
    try:
        data = groq.generate_json(system_prompt=system_prompt, user_prompt=user_prompt, temperature=0.1)
        items = data.get("hotels") or []
        hotels: list[HotelOption] = []
        for item in items[:5]:
            name = (item.get("name") or "").strip()
            desc = (item.get("description") or "").strip()
            if not name or not desc:
                continue
            hotels.append(
                HotelOption(
                    name=name,
                    location=item.get("location"),
                    description=desc,
                    estimated_price_note=item.get("estimated_price_note"),
                    source_url=item.get("source_url"),
                    category=item.get("category") or tier.title(),
                    availability_verified=False,
                )
            )
        return hotels
    except GroqServiceError as exc:
        logger.info("Hotel summary fallback (Groq unavailable): %s", exc)
        return []


def hotel_research_agent(state: TripMateState) -> dict[str, Any]:
    """LangGraph node for Agent 3: research hotels via Tavily search."""
    parsed = state.get("parsed_details") or {}
    trace = list(state.get("agent_trace") or [])
    errors = list(state.get("errors") or [])

    destination = parsed.get("destination") or ""
    num_days = int(parsed.get("num_days") or 3)
    travelers = int(parsed.get("travelers") or 1)
    budget_inr = parsed.get("budget_inr")
    accommodation_pref = (parsed.get("accommodation_preference") or "").strip()
    tier = accommodation_pref.lower() if accommodation_pref else _infer_budget_tier(budget_inr, num_days, travelers)

    tavily = TavilyService()
    if not tavily.is_configured:
        result = HotelResults(
            status="unavailable",
            message=(
                "Live hotel research is currently unavailable because TAVILY_API_KEY is not configured. "
                "Add your Tavily API key to `.env` to search real accommodation options. "
                "No unverified bookings or fake prices are displayed."
            ),
            hotels=[],
        )
        trace.append(
            {
                "agent": "Hotel Research Agent",
                "status": "warning",
                "summary": "TAVILY_API_KEY missing; hotel web research skipped.",
            }
        )
        return {"hotels": result.model_dump(), "agent_trace": trace}

    query = f"best {tier} hotels and stays in {destination} India price per night location review"
    try:
        raw_results = tavily.search(query, max_results=5, search_depth="basic")
        hotels = _summarize_with_groq(destination, tier, raw_results)

        if not hotels and raw_results:
            # Direct transparent mapping from Tavily results without inventing details.
            for item in raw_results[:5]:
                snippet = item.get("content", "")[:260].strip()
                hotels.append(
                    HotelOption(
                        name=item.get("title", "Accommodation Reference"),
                        location=destination,
                        description=snippet or "Web search result for stays in this destination.",
                        estimated_price_note=_extract_price_hint(item.get("content", "")),
                        source_url=item.get("url"),
                        category=tier.title(),
                        availability_verified=False,
                    )
                )

        if hotels:
            result = HotelResults(
                status="researched",
                message=(
                    f"Found {len(hotels)} web-researched {tier} accommodation option(s) for {destination}. "
                    "Verify live availability and exact room rates before booking."
                ),
                hotels=hotels,
            )
            trace.append(
                {
                    "agent": "Hotel Research Agent",
                    "status": "completed",
                    "summary": f"Researched {len(hotels)} {tier} hotel result(s) via Tavily (unverified availability).",
                }
            )
        else:
            result = HotelResults(
                status="unavailable",
                message=f"Tavily did not return accommodation matches for {destination}.",
                hotels=[],
            )
            trace.append(
                {
                    "agent": "Hotel Research Agent",
                    "status": "warning",
                    "summary": "No matching hotel snippets returned by Tavily.",
                }
            )
    except TavilyServiceError as exc:
        errors.append(f"Hotel Search API: {exc}")
        result = HotelResults(
            status="error",
            message=f"{exc} Live room availability cannot be verified right now.",
            hotels=[],
        )
        trace.append(
            {
                "agent": "Hotel Research Agent",
                "status": "error",
                "summary": str(exc),
            }
        )

    return {
        "hotels": result.model_dump(),
        "errors": errors,
        "agent_trace": trace,
    }
