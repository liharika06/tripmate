"""Agent 1: Travel Request Analysis Agent.

Responsibilities:
- Understand the user's natural-language travel request and/or structured form fields.
- Extract departure city, destination, travel dates, duration, number of travellers,
  budget (in INR), preferences, and additional requirements.
- Validate missing or invalid inputs (e.g., end date before start date).
"""

from __future__ import annotations

import logging
import re
from datetime import date, timedelta
from typing import Any

from app.agents.state import TripMateState
from app.schemas import ParsedTravelDetails
from app.services.groq_service import GroqService, GroqServiceError

logger = logging.getLogger(__name__)

# Known preference keywords mapped to clean display labels.
PREFERENCE_KEYWORDS: dict[str, str] = {
    "beach": "Beaches",
    "beaches": "Beaches",
    "adventure": "Adventure Activities",
    "trek": "Trekking & Hiking",
    "hiking": "Trekking & Hiking",
    "water sports": "Water Sports",
    "food": "Local Food",
    "cuisine": "Local Food",
    "street food": "Local Food",
    "sunset": "Sunset Views",
    "sunrise": "Sunrise Views",
    "mountain": "Mountains",
    "hill": "Mountains",
    "nature": "Nature & Scenic",
    "backwater": "Backwaters",
    "heritage": "Heritage & Culture",
    "history": "Heritage & Culture",
    "temple": "Spiritual & Temples",
    "spiritual": "Spiritual & Temples",
    "nightlife": "Nightlife",
    "shopping": "Shopping",
    "relax": "Relaxation",
    "wellness": "Wellness & Spa",
    "family": "Family Friendly",
    "romantic": "Romantic",
    "honeymoon": "Romantic",
    "photography": "Photography",
    "wildlife": "Wildlife & Safari",
    "peaceful": "Peaceful & Quiet",
    "quiet": "Peaceful & Quiet",
    "calm": "Peaceful & Quiet",
}

# Approximate planning conversion rates to INR (for normalizing non-INR budget inputs).
APPROX_FX_TO_INR: dict[str, float] = {
    "INR": 1.0,
    "USD": 84.0,
    "EUR": 91.0,
    "GBP": 106.0,
    "AED": 23.0,
    "SGD": 63.0,
}


def parse_natural_language_heuristically(text: str) -> dict[str, Any]:
    """Deterministic fallback parser for natural-language trip prompts."""
    extracted: dict[str, Any] = {}
    if not text:
        return extracted

    cleaned = text.strip()

    # Days: e.g., "5-day", "5 days", "for 4 day"
    days_match = re.search(r"\b(\d{1,2})\s*-?\s*days?\b", cleaned, flags=re.IGNORECASE)
    if days_match:
        extracted["num_days"] = int(days_match.group(1))

    # Travellers: e.g., "for 2 people", "3 travelers", "4 friends", "solo", "couple"
    lowered = cleaned.lower()
    if re.search(r"\b(solo|alone|just me|myself)\b", lowered):
        extracted["travelers"] = 1
    elif re.search(r"\b(couple|honeymoon)\b", lowered):
        extracted["travelers"] = 2
    else:
        pax_match = re.search(
            r"\b(\d{1,2})\s*(?:people|persons?|travellers?|travelers?|adults?|friends?|guests?|members?|pax)\b",
            cleaned,
            flags=re.IGNORECASE,
        )
        if pax_match:
            extracted["travelers"] = int(pax_match.group(1))

    # Budget in INR: e.g., "₹25,000", "Rs. 40000", "INR 1.5 lakh", "25k"
    lakh_match = re.search(
        r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs)\b",
        cleaned,
        flags=re.IGNORECASE,
    )
    if lakh_match:
        extracted["budget_inr"] = float(lakh_match.group(1)) * 100_000
    else:
        k_match = re.search(
            r"(?:budget(?:\s+of|\s+is)?\s*)?(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)\s*k\b",
            cleaned,
            flags=re.IGNORECASE,
        )
        if k_match:
            extracted["budget_inr"] = float(k_match.group(1)) * 1_000
        else:
            amt_match = re.search(
                r"(?:₹|rs\.?\s*|inr\s*)(\d[\d,]*(?:\.\d+)?)",
                cleaned,
                flags=re.IGNORECASE,
            )
            if amt_match:
                extracted["budget_inr"] = float(amt_match.group(1).replace(",", ""))
            else:
                word_budget = re.search(
                    r"budget\s*(?:of|is|under|around|:)?\s*(\d[\d,]*)",
                    cleaned,
                    flags=re.IGNORECASE,
                )
                if word_budget:
                    extracted["budget_inr"] = float(word_budget.group(1).replace(",", ""))

    # Departure city: e.g., "from Delhi to Goa", "leaving from Mumbai"
    from_match = re.search(
        r"\bfrom\s+([A-Za-z][A-Za-z\s]{1,28}?)(?=\s+(?:to|for|with|on|in|under)\b|[.,;]|$)",
        cleaned,
        flags=re.IGNORECASE,
    )
    if from_match:
        extracted["departure_city"] = from_match.group(1).strip().title()

    # Destination: e.g., "trip from Delhi to Ladakh", "trip to Goa for", "visit Manali"
    dest_patterns = [
        r"\b(?:trip|travel|vacation|holiday|tour|getaway|itinerary|fly|go)\s+(?:from\s+[A-Za-z][A-Za-z\s]{1,28}?\s+)?to\s+([A-Za-z][A-Za-z\s]{1,32}?)(?=\s+(?:for|from|with|in|on|under|budget|by|during|\d)\b|[.,;!?]|$)",
        r"\bto\s+([A-Za-z][A-Za-z\s]{1,28}?)(?=\s+(?:for|from|with|in|on|under|budget|\d)\b|[.,;!?]|$)",
        r"\bvisit\s+([A-Za-z][A-Za-z\s]{1,28}?)(?=\s+(?:for|from|with|in|on|under|budget|\d)\b|[.,;!?]|$)",
    ]
    stop_words = {
        "beaches", "mountains", "travel", "plan", "trip", "a", "an", "the", "my",
        "for", "from", "with", "in", "on", "people", "vacation", "holiday",
    }
    for pattern in dest_patterns:
        match = re.search(pattern, cleaned, flags=re.IGNORECASE)
        if match:
            candidate = match.group(1).strip()
            first_word = candidate.split()[0].lower() if candidate else ""
            if (
                candidate.lower() not in stop_words
                and first_word not in {"from", "for", "with", "to"}
                and len(candidate) >= 2
            ):
                extracted["destination"] = candidate.title()
                break

    # Preferences
    found_prefs: list[str] = []
    seen: set[str] = set()
    for keyword, label in PREFERENCE_KEYWORDS.items():
        if re.search(rf"\b{re.escape(keyword)}\b", lowered) and label not in seen:
            found_prefs.append(label)
            seen.add(label)
    if found_prefs:
        extracted["preferences"] = found_prefs

    return extracted


def _llm_extract_details(nl_text: str) -> dict[str, Any]:
    """Use Groq LLM to extract structured travel fields when configured."""
    groq = GroqService()
    if not groq.is_configured or not nl_text:
        return {}

    system_prompt = (
        "You are Agent 1 (Travel Request Analysis Agent) in TripMate AI. "
        "Extract structured travel parameters from the user's message into JSON with these exact keys:\n"
        '{"departure_city": string|null, "destination": string|null, "start_date": "YYYY-MM-DD"|null, '
        '"end_date": "YYYY-MM-DD"|null, "num_days": integer|null, "travelers": integer|null, '
        '"budget_inr": number|null, "preferences": [string], "additional_requirements": string|null}.\n'
        "Rules:\n"
        "- Never invent a departure city, dates, or budget not mentioned by the user.\n"
        "- Convert shorthand Indian amounts like '25k' -> 25000, '1.5 lakh' -> 150000.\n"
        f"- Today's date is {date.today().isoformat()}."
    )
    return groq.generate_json(system_prompt=system_prompt, user_prompt=nl_text, temperature=0.1)


def _safe_parse_date(value: Any) -> date | None:
    if not value:
        return None
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value).strip()[:10])
    except ValueError:
        return None


def travel_request_analysis_agent(state: TripMateState) -> dict[str, Any]:
    """LangGraph node for Agent 1: parse and validate the user's travel request."""
    raw = state.get("raw_input") or {}
    trace = list(state.get("agent_trace") or [])
    errors = list(state.get("errors") or [])

    nl_text = (raw.get("natural_language_request") or "").strip()
    heuristic = parse_natural_language_heuristically(nl_text) if nl_text else {}

    llm_extracted: dict[str, Any] = {}
    used_llm = False
    if nl_text:
        try:
            llm_extracted = _llm_extract_details(nl_text)
            if llm_extracted:
                used_llm = True
        except GroqServiceError as exc:
            logger.info("Agent 1 using heuristic parser because Groq failed: %s", exc)

    def pick(field: str, fallback: Any = None) -> Any:
        # Priority: explicit form value > LLM extraction > heuristic parser > fallback.
        if raw.get(field) not in (None, "", []):
            return raw.get(field)
        if llm_extracted.get(field) not in (None, "", []):
            return llm_extracted.get(field)
        if heuristic.get(field) not in (None, "", []):
            return heuristic.get(field)
        return fallback

    departure_city = pick("departure_city")
    destination = pick("destination")
    start_d = _safe_parse_date(pick("start_date"))
    end_d = _safe_parse_date(pick("end_date"))
    travelers_val = pick("travelers", 1)
    currency = str(raw.get("currency") or "INR").strip().upper()
    fx_rate = APPROX_FX_TO_INR.get(currency, 1.0)
    raw_budget = raw.get("budget_inr") if raw.get("budget_inr") not in (None, "") else raw.get("budget")
    if raw_budget not in (None, "") and currency != "INR" and raw.get("budget_inr") in (None, ""):
        try:
            budget_val: Any = float(raw_budget) * fx_rate
        except (TypeError, ValueError):
            budget_val = raw_budget
    elif raw_budget not in (None, ""):
        budget_val = raw_budget
    else:
        budget_val = pick("budget_inr")
    accommodation_pref = pick("accommodation_preference")
    additional = pick("additional_requirements")

    # Merge preferences from form + NL without duplicates.
    merged_prefs: list[str] = []
    seen_prefs: set[str] = set()
    for src in (raw.get("preferences") or [], llm_extracted.get("preferences") or [], heuristic.get("preferences") or []):
        for item in src:
            label = str(item).strip()
            if label and label.lower() not in seen_prefs:
                merged_prefs.append(label)
                seen_prefs.add(label.lower())

    validation_errors: list[str] = []
    warnings: list[str] = []

    if not destination:
        validation_errors.append(
            "Destination is missing. Please specify where you would like to travel (e.g., Goa, Manali, Kerala)."
        )

    # Validate travellers.
    try:
        travelers = int(travelers_val)
        if travelers < 1 or travelers > 30:
            validation_errors.append("Number of travellers must be between 1 and 30.")
            travelers = max(1, min(travelers, 30))
    except (TypeError, ValueError):
        validation_errors.append("Number of travellers must be a valid whole number.")
        travelers = 1

    # Validate budget.
    budget_inr: float | None = None
    if budget_val is not None:
        try:
            budget_inr = float(budget_val)
            if budget_inr <= 0:
                validation_errors.append("Budget must be a positive amount in INR.")
                budget_inr = None
            elif budget_inr < 2000:
                warnings.append(
                    f"Budget of ₹{budget_inr:,.0f} is very low for a full trip. Consider adjusting or keeping it a day trip."
                )
        except (TypeError, ValueError):
            validation_errors.append("Budget must be a valid number in INR.")

    # Validate & compute trip duration.
    num_days_raw = pick("num_days")
    num_days = 3
    if start_d and end_d:
        if end_d < start_d:
            validation_errors.append("Ending date cannot be earlier than starting date.")
        else:
            num_days = (end_d - start_d).days + 1
            if start_d < date.today():
                warnings.append("Starting date is in the past; itinerary is planned as a template for those dates.")
    elif num_days_raw:
        try:
            num_days = int(num_days_raw)
            if start_d and not end_d:
                end_d = start_d + timedelta(days=max(0, num_days - 1))
        except (TypeError, ValueError):
            num_days = 3
    elif start_d and not end_d:
        end_d = start_d + timedelta(days=2)
        warnings.append("No ending date provided; defaulting to a 3-day itinerary.")
    else:
        warnings.append("No travel dates provided; planning a flexible day-by-day itinerary.")

    if num_days < 1:
        validation_errors.append("Trip duration must be at least 1 day.")
        num_days = 1
    elif num_days > 21:
        warnings.append("Trips longer than 21 days are capped to a 14-day detailed schedule for readability.")
        num_days = 14

    if not departure_city:
        warnings.append(
            "No departure city specified — flight search will check arrivals only (if available)."
        )

    is_valid = len(validation_errors) == 0

    parsed = ParsedTravelDetails(
        departure_city=str(departure_city).strip() if departure_city else None,
        destination=str(destination).strip() if destination else None,
        start_date=start_d.isoformat() if start_d else None,
        end_date=end_d.isoformat() if end_d else None,
        num_days=num_days,
        travelers=travelers,
        budget_inr=budget_inr,
        currency=currency,
        accommodation_preference=str(accommodation_pref).strip() if accommodation_pref else None,
        preferences=merged_prefs,
        additional_requirements=str(additional).strip() if additional else None,
        validation_errors=validation_errors,
        warnings=warnings,
        is_valid=is_valid,
    )

    if is_valid:
        mode = "Groq + validation" if used_llm else "smart parser + validation"
        trace.append(
            {
                "agent": "Travel Request Analysis Agent",
                "status": "completed",
                "summary": f"Extracted {parsed.num_days}-day trip to {parsed.destination} for {parsed.travelers} traveller(s) ({mode}).",
            }
        )
    else:
        errors.extend(validation_errors)
        trace.append(
            {
                "agent": "Travel Request Analysis Agent",
                "status": "error",
                "summary": "; ".join(validation_errors),
            }
        )

    return {
        "parsed_details": parsed.model_dump(),
        "is_valid": is_valid,
        "status": "in_progress" if is_valid else "validation_error",
        "errors": errors,
        "agent_trace": trace,
    }
