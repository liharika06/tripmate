"""Agent 4: Itinerary Planning Agent.

Uses Groq LLM through LangChain to generate a personalised day-by-day travel
itinerary (morning, afternoon, evening), plus curated tourist attractions and
local food recommendations.
"""

from __future__ import annotations

import logging
from typing import Any

from app.agents.state import TripMateState
from app.schemas import AttractionItem, FoodRecommendation, ItineraryDay
from app.services.groq_service import GroqService, GroqServiceError
from app.services.tavily_service import TavilyService, TavilyServiceError

logger = logging.getLogger(__name__)


def _gather_destination_context(destination: str, preferences: list[str]) -> str:
    """Optionally enrich Groq's prompt with Tavily web research."""
    tavily = TavilyService()
    if not tavily.is_configured:
        return ""
    pref_str = " ".join(preferences[:3]) if preferences else "top attractions local food"
    try:
        results = tavily.search(
            f"{destination} tourist attractions {pref_str} local restaurants",
            max_results=4,
            search_depth="basic",
        )
        return "\n".join(
            f"- {r['title']}: {r['content'][:280]}" for r in results
        )
    except TavilyServiceError as exc:
        logger.info("Skipping Tavily attraction enrichment: %s", exc)
        return ""


def _build_template_itinerary(
    destination: str,
    num_days: int,
    preferences: list[str],
    budget_inr: float | None,
) -> tuple[list[ItineraryDay], list[AttractionItem], list[FoodRecommendation]]:
    """Honest, clearly-labeled structural fallback when GROQ_API_KEY is not set."""
    pref_focus = ", ".join(preferences) if preferences else "sightseeing and local culture"
    per_day = round(budget_inr / max(num_days, 1), 0) if budget_inr else None

    themes = [
        "Arrival & Neighbourhood Exploration",
        "Signature Landmarks & Local Flavours",
        "Culture, Nature & Hidden Gems",
        "Adventure & Scenic Highlights",
        "Markets, Leisure & Sunset Farewell",
    ]
    days: list[ItineraryDay] = []
    for i in range(1, num_days + 1):
        theme = themes[(i - 1) % len(themes)]
        days.append(
            ItineraryDay(
                day=i,
                title=f"Day {i}: {theme} in {destination}",
                morning=(
                    f"Settle in and explore a central area of {destination} focused on {pref_focus}. "
                    "(Template schedule — configure GROQ_API_KEY in .env for AI-personalised places and timings.)"
                ),
                afternoon=(
                    f"Visit a popular landmark, museum, or outdoor spot in {destination} and pause for regional lunch."
                ),
                evening=(
                    f"Relax at a scenic viewpoint, waterfront, or lively local market in {destination}."
                ),
                food_highlight=f"Regional speciality meal in {destination}",
                estimated_day_cost_inr=per_day,
            )
        )

    attractions = [
        AttractionItem(
            name=f"Top Highlights of {destination}",
            description=(
                "Configure GROQ_API_KEY (and optionally TAVILY_API_KEY) in `.env` "
                "to populate specific named attractions tailored to your preferences."
            ),
            best_time="Morning or late afternoon",
            category=preferences[0] if preferences else "Sightseeing",
        )
    ]
    foods = [
        FoodRecommendation(
            name=f"Local {destination} Cuisine",
            specialty="Traditional regional dishes and street-food spots",
            type="Local Dining",
            budget_note="Varies by venue — configure GROQ_API_KEY for curated picks.",
        )
    ]
    return days, attractions, foods


def itinerary_planning_agent(state: TripMateState) -> dict[str, Any]:
    """LangGraph node for Agent 4: create day-by-day itinerary, attractions, and food list."""
    parsed = state.get("parsed_details") or {}
    trace = list(state.get("agent_trace") or [])
    errors = list(state.get("errors") or [])
    metadata = dict(state.get("metadata") or {})

    destination = parsed.get("destination") or "your destination"
    num_days = int(parsed.get("num_days") or 3)
    travelers = int(parsed.get("travelers") or 1)
    budget_inr = parsed.get("budget_inr")
    preferences = parsed.get("preferences") or []
    additional = parsed.get("additional_requirements") or "None"
    start_date = parsed.get("start_date") or "Flexible"

    groq = GroqService()
    if not groq.is_configured:
        days, attractions, foods = _build_template_itinerary(
            destination, num_days, preferences, budget_inr
        )
        metadata["itinerary_source"] = "template_fallback"
        trace.append(
            {
                "agent": "Itinerary Planning Agent",
                "status": "warning",
                "summary": "GROQ_API_KEY missing; generated structural template (not AI-personalised).",
            }
        )
        return {
            "itinerary": [d.model_dump() for d in days],
            "attractions": [a.model_dump() for a in attractions],
            "food_recommendations": [f.model_dump() for f in foods],
            "metadata": metadata,
            "agent_trace": trace,
        }

    research_context = _gather_destination_context(destination, preferences)
    budget_text = f"₹{budget_inr:,.0f} total for {travelers} traveller(s)" if budget_inr else "Moderate / unspecified"

    system_prompt = (
        "You are Agent 4 (Itinerary Planning Agent) in TripMate AI. "
        "Design a realistic, well-paced day-by-day itinerary tailored to the traveller's preferences and budget.\n"
        "Respond strictly with JSON using this exact schema:\n"
        "{\n"
        '  "itinerary": [\n'
        "    {\n"
        '      "day": 1,\n'
        '      "title": "Short catchy day title",\n'
        '      "morning": "Specific morning activities, real places, pacing",\n'
        '      "afternoon": "Specific afternoon activities and lunch area",\n'
        '      "evening": "Specific evening/sunset activities and dinner vibe",\n'
        '      "food_highlight": "Recommended local dish or spot for the day",\n'
        '      "estimated_day_cost_inr": 4500\n'
        "    }\n"
        "  ],\n"
        '  "attractions": [\n'
        '    {"name": "Place Name", "description": "Why visit", "best_time": "Morning/Sunset", "category": "Beach/Heritage/Adventure"}\n'
        "  ],\n"
        '  "food_recommendations": [\n'
        '    {"name": "Restaurant or Dish", "specialty": "What to try", "type": "Cafe/Seafood/Street Food", "budget_note": "₹300-600 per person"}\n'
        "  ]\n"
        "}\n"
        "Rules:\n"
        f"- Generate EXACTLY {num_days} day objects numbered 1 to {num_days}.\n"
        "- Include 5-6 attractions and 4-5 food recommendations.\n"
        "- Never invent exact flight prices or claim live hotel availability.\n"
        "- Keep daily pacing geographically sensible (avoid criss-crossing the whole region in one day)."
    )

    user_prompt = (
        f"Destination: {destination}\n"
        f"Trip Duration: {num_days} day(s)\n"
        f"Start Date: {start_date}\n"
        f"Travellers: {travelers}\n"
        f"Budget: {budget_text}\n"
        f"Preferences: {', '.join(preferences) if preferences else 'General sightseeing & local food'}\n"
        f"Additional Requirements: {additional}\n"
    )
    if research_context:
        user_prompt += f"\nRecent Web Research Snippets:\n{research_context}\n"

    try:
        data = groq.generate_json(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=0.45,
            max_tokens=3000,
        )
        raw_days = data.get("itinerary") or []
        days = []
        for idx, item in enumerate(raw_days[:num_days], start=1):
            cost = item.get("estimated_day_cost_inr")
            try:
                cost_num = float(cost) if cost is not None else None
            except (TypeError, ValueError):
                cost_num = None
            days.append(
                ItineraryDay(
                    day=int(item.get("day") or idx),
                    title=str(item.get("title") or f"Day {idx} in {destination}"),
                    morning=str(item.get("morning") or "Explore local surroundings."),
                    afternoon=str(item.get("afternoon") or "Visit key destination landmarks."),
                    evening=str(item.get("evening") or "Relax and enjoy dinner."),
                    food_highlight=item.get("food_highlight"),
                    estimated_day_cost_inr=cost_num,
                )
            )

        attractions = [
            AttractionItem(
                name=str(a.get("name") or "Attraction"),
                description=str(a.get("description") or ""),
                best_time=a.get("best_time"),
                category=a.get("category"),
            )
            for a in (data.get("attractions") or [])[:8]
            if a.get("name")
        ]
        foods = [
            FoodRecommendation(
                name=str(f.get("name") or "Local Specialty"),
                specialty=str(f.get("specialty") or ""),
                type=f.get("type"),
                budget_note=f.get("budget_note"),
            )
            for f in (data.get("food_recommendations") or [])[:6]
            if f.get("name")
        ]

        if not days:
            raise GroqServiceError("Groq returned an empty itinerary array.")

        metadata["itinerary_source"] = "groq_llm"
        trace.append(
            {
                "agent": "Itinerary Planning Agent",
                "status": "completed",
                "summary": f"Generated {len(days)}-day AI itinerary, {len(attractions)} attractions, and {len(foods)} food picks.",
            }
        )
        return {
            "itinerary": [d.model_dump() for d in days],
            "attractions": [a.model_dump() for a in attractions],
            "food_recommendations": [f.model_dump() for f in foods],
            "metadata": metadata,
            "agent_trace": trace,
        }
    except GroqServiceError as exc:
        errors.append(f"Itinerary LLM: {exc}")
        days, attractions, foods = _build_template_itinerary(
            destination, num_days, preferences, budget_inr
        )
        metadata["itinerary_source"] = "template_fallback_after_error"
        trace.append(
            {
                "agent": "Itinerary Planning Agent",
                "status": "error",
                "summary": f"{exc} Fell back to template schedule.",
            }
        )
        return {
            "itinerary": [d.model_dump() for d in days],
            "attractions": [a.model_dump() for a in attractions],
            "food_recommendations": [f.model_dump() for f in foods],
            "metadata": metadata,
            "errors": errors,
            "agent_trace": trace,
        }
