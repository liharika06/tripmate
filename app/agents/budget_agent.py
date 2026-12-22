"""Agent 5: Budget Estimation Agent.

Calculates a transparent, category-wise travel expense estimate in INR using
deterministic formulas (never relies on LLM arithmetic). Flags a clear warning
when the estimated total exceeds the user's stated budget.
"""

from __future__ import annotations

import math
from typing import Any

from app.agents.state import TripMateState
from app.schemas import BudgetBreakdown, BudgetCategory

# Approximate daily/trip planning tiers (INR) — NOT live quotes.
INTERNATIONAL_KEYWORDS = {
    "dubai", "singapore", "bangkok", "thailand", "bali", "indonesia",
    "maldives", "europe", "paris", "london", "tokyo", "japan",
    "new york", "usa", "kuala lumpur", "malaysia", "vietnam", "sri lanka",
    "colombo", "nepal", "kathmandu",
}

PREMIUM_DOMESTIC_KEYWORDS = {
    "ladakh", "leh", "andaman", "srinagar", "kashmir", "udaipur",
    "shimla", "manali", "mumbai", "delhi", "bengaluru", "bangalore",
}

LEISURE_DOMESTIC_KEYWORDS = {
    "goa", "kerala", "alleppey", "munnar", "jaipur", "jodhpur",
    "rishikesh", "coorg", "ooty", "darjeeling", "gangtok", "pondicherry",
}


def _classify_destination(destination: str) -> str:
    lowered = destination.lower()
    if any(k in lowered for k in INTERNATIONAL_KEYWORDS):
        return "international"
    if any(k in lowered for k in PREMIUM_DOMESTIC_KEYWORDS):
        return "premium_domestic"
    if any(k in lowered for k in LEISURE_DOMESTIC_KEYWORDS):
        return "leisure_domestic"
    return "standard_domestic"


def budget_estimation_agent(state: TripMateState) -> dict[str, Any]:
    """LangGraph node for Agent 5: compute category-wise INR budget estimate."""
    parsed = state.get("parsed_details") or {}
    trace = list(state.get("agent_trace") or [])

    destination = parsed.get("destination") or ""
    num_days = max(1, int(parsed.get("num_days") or 3))
    nights = max(1, num_days - 1) if num_days > 1 else 1
    travelers = max(1, int(parsed.get("travelers") or 1))
    user_budget = parsed.get("budget_inr")
    preferences = [p.lower() for p in (parsed.get("preferences") or [])]
    accommodation_pref = (parsed.get("accommodation_preference") or "").lower()

    tier = _classify_destination(destination)

    # Number of shared rooms needed (2 travellers per standard room).
    rooms = math.ceil(travelers / 2)

    if tier == "international":
        room_per_night = 5500
        transit_per_person = 28000
        local_transit_per_day = 1800
        food_per_person_day = 1600
        activity_per_person_day = 2000
    elif tier == "premium_domestic":
        room_per_night = 3200
        transit_per_person = 6500
        local_transit_per_day = 1200
        food_per_person_day = 950
        activity_per_person_day = 1100
    elif tier == "leisure_domestic":
        room_per_night = 2400
        transit_per_person = 4500
        local_transit_per_day = 900
        food_per_person_day = 800
        activity_per_person_day = 900
    else:
        room_per_night = 2000
        transit_per_person = 3500
        local_transit_per_day = 700
        food_per_person_day = 650
        activity_per_person_day = 650

    # Mild adjustments based on user preferences.
    if any("adventure" in p or "water sport" in p or "trek" in p for p in preferences):
        activity_per_person_day *= 1.35
    if any("luxury" in p or "wellness" in p or "spa" in p for p in preferences) or "luxury" in accommodation_pref or "resort" in accommodation_pref:
        room_per_night *= 1.5
    if any("budget" in p or "backpack" in p for p in preferences) or "hostel" in accommodation_pref or "budget" in accommodation_pref:
        room_per_night *= 0.72
        food_per_person_day *= 0.8
    if "boutique" in accommodation_pref:
        room_per_night *= 1.25

    # If user gave a tight domestic budget, nudge planning tier toward budget stays
    # (still honest — if it still exceeds, we explicitly warn the user!).
    accommodation = round(rooms * nights * room_per_night, 0)
    intercity_plus_local = round(
        (travelers * transit_per_person) + (num_days * local_transit_per_day), 0
    )
    food = round(travelers * num_days * food_per_person_day, 0)
    activities = round(travelers * num_days * activity_per_person_day, 0)
    subtotal = accommodation + intercity_plus_local + food + activities
    misc = round(subtotal * 0.10, 0)
    total = accommodation + intercity_plus_local + food + activities + misc

    def share(amount: float) -> float:
        return round((amount / total) * 100, 1) if total > 0 else 0.0

    categories = [
        BudgetCategory(
            category="Accommodation",
            estimated_inr=accommodation,
            share_percent=share(accommodation),
            notes=f"~{rooms} room(s) × {nights} night(s) at ~₹{room_per_night:,.0f}/night ({tier.replace('_', ' ')} planning range).",
        ),
        BudgetCategory(
            category="Transportation",
            estimated_inr=intercity_plus_local,
            share_percent=share(intercity_plus_local),
            notes="Estimated round-trip intercity travel (train/bus/budget flight) + local rentals/cabs.",
        ),
        BudgetCategory(
            category="Food & Dining",
            estimated_inr=food,
            share_percent=share(food),
            notes=f"~₹{food_per_person_day:,.0f}/person/day covering breakfast, local meals, cafes & snacks.",
        ),
        BudgetCategory(
            category="Activities & Sightseeing",
            estimated_inr=activities,
            share_percent=share(activities),
            notes="Entry tickets, guided tours, water sports or adventure activities (preference-adjusted).",
        ),
        BudgetCategory(
            category="Miscellaneous & Buffer",
            estimated_inr=misc,
            share_percent=share(misc),
            notes="10% contingency for shopping, tips, water, emergencies & local fees.",
        ),
    ]

    within_budget = True
    difference_inr: float | None = None
    warning_message: str | None = None

    if user_budget is not None:
        difference_inr = round(user_budget - total, 0)
        if total > user_budget:
            within_budget = False
            overage = abs(difference_inr)
            warning_message = (
                f"Estimated cost (₹{total:,.0f}) exceeds your stated budget (₹{user_budget:,.0f}) "
                f"by approximately ₹{overage:,.0f}. Consider overnight trains/buses instead of flights, "
                "hostels or homestays, off-season dates, or trimming paid activities."
            )

    breakdown = BudgetBreakdown(
        currency="INR",
        user_budget_inr=round(user_budget, 0) if user_budget is not None else None,
        total_estimated_inr=round(total, 0),
        per_person_inr=round(total / travelers, 0),
        per_day_inr=round(total / num_days, 0),
        within_budget=within_budget,
        difference_inr=difference_inr,
        warning_message=warning_message,
        categories=categories,
    )

    trace_status = "completed" if within_budget else "warning"
    trace_summary = (
        f"Estimated total ₹{total:,.0f} (₹{breakdown.per_person_inr:,.0f}/person)"
        + ("" if within_budget else f" — exceeds ₹{user_budget:,.0f} budget.")
    )
    trace.append(
        {
            "agent": "Budget Estimation Agent",
            "status": trace_status,
            "summary": trace_summary,
        }
    )

    return {
        "budget": breakdown.model_dump(),
        "agent_trace": trace,
    }
