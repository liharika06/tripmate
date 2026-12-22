"""Pydantic schemas for validating TripMate AI API requests and responses."""

from __future__ import annotations

from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator


class TravelPlanRequest(BaseModel):
    """Input payload for POST /api/plan.

    Users can submit structured form fields, a natural-language prompt, or both.
    """

    natural_language_request: str | None = Field(
        default=None,
        max_length=2000,
        description="Conversational description of the trip request.",
    )
    departure_city: str | None = Field(default=None, max_length=120)
    destination: str | None = Field(default=None, max_length=120)
    start_date: date | None = None
    end_date: date | None = None
    travelers: int | None = Field(default=None, ge=1, le=30)
    budget_inr: float | None = Field(default=None, gt=0, le=100_000_000)
    budget: float | None = Field(default=None, gt=0, le=100_000_000)
    currency: str = Field(default="INR", max_length=10)
    accommodation_preference: str | None = Field(default=None, max_length=80)
    preferences: list[str] = Field(default_factory=list)
    additional_requirements: str | None = Field(default=None, max_length=1000)
    thread_id: str | None = Field(
        default=None,
        max_length=100,
        description="Optional existing conversation thread ID.",
    )

    @field_validator("departure_city", "destination", "additional_requirements", "natural_language_request", "accommodation_preference")
    @classmethod
    def strip_blank_strings(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @field_validator("currency")
    @classmethod
    def normalize_currency(cls, value: str) -> str:
        cleaned = (value or "INR").strip().upper()
        supported = {"INR", "USD", "EUR", "GBP", "AED", "SGD"}
        return cleaned if cleaned in supported else "INR"

    @field_validator("preferences")
    @classmethod
    def clean_preferences(cls, value: list[str]) -> list[str]:
        cleaned: list[str] = []
        seen: set[str] = set()
        for item in value:
            label = item.strip()
            if label and label.lower() not in seen:
                cleaned.append(label)
                seen.add(label.lower())
        return cleaned

    @model_validator(mode="after")
    def validate_minimum_input(self) -> "TravelPlanRequest":
        if not self.natural_language_request and not self.destination:
            raise ValueError(
                "Please provide either a destination or a natural-language travel request."
            )
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("Ending date cannot be earlier than starting date.")
        return self


class ChatRequest(BaseModel):
    """Input payload for POST /api/chat to continue a travel planning conversation."""

    thread_id: str = Field(..., min_length=4, max_length=100)
    message: str = Field(..., min_length=1, max_length=2000)

    @field_validator("thread_id", "message")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class ParsedTravelDetails(BaseModel):
    """Structured travel parameters extracted by Agent 1."""

    departure_city: str | None = None
    destination: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    num_days: int = 3
    travelers: int = 1
    budget_inr: float | None = None
    currency: str = "INR"
    accommodation_preference: str | None = None
    preferences: list[str] = Field(default_factory=list)
    additional_requirements: str | None = None
    validation_errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    is_valid: bool = True


class FlightOption(BaseModel):
    """Verified flight record returned from AviationStack (no invented fields)."""

    airline: str
    flight_number: str | None = None
    departure_airport: str | None = None
    departure_iata: str | None = None
    departure_time: str | None = None
    arrival_airport: str | None = None
    arrival_iata: str | None = None
    arrival_time: str | None = None
    status: str | None = None
    price_inr: str | None = None
    verified: bool = True


class FlightResults(BaseModel):
    """Output schema for Agent 2: Flight Research Agent."""

    status: Literal["available", "partial", "unavailable", "skipped", "error"]
    message: str
    source: str = "AviationStack API"
    pricing_note: str = (
        "Live ticket prices are only displayed when verified by the API. "
        "AviationStack's standard flight endpoints do not return live fares."
    )
    flights: list[FlightOption] = Field(default_factory=list)


class HotelOption(BaseModel):
    """Researched hotel option from Tavily search (not live booking availability)."""

    name: str
    location: str | None = None
    description: str
    estimated_price_note: str | None = None
    source_url: str | None = None
    category: str | None = None
    availability_verified: bool = False


class HotelResults(BaseModel):
    """Output schema for Agent 3: Hotel Research Agent."""

    status: Literal["researched", "unavailable", "error"]
    message: str
    source: str = "Tavily Web Search"
    disclaimer: str = (
        "Researched web information only. Room availability and live booking prices "
        "are NOT verified — always confirm on the hotel or booking platform."
    )
    hotels: list[HotelOption] = Field(default_factory=list)


class ItineraryDay(BaseModel):
    """A single day of the generated travel itinerary."""

    day: int
    title: str
    morning: str
    afternoon: str
    evening: str
    food_highlight: str | None = None
    estimated_day_cost_inr: float | None = None


class AttractionItem(BaseModel):
    """Recommended tourist attraction."""

    name: str
    description: str
    best_time: str | None = None
    category: str | None = None


class FoodRecommendation(BaseModel):
    """Recommended local dish, cafe, or restaurant."""

    name: str
    specialty: str
    type: str | None = None
    budget_note: str | None = None


class BudgetCategory(BaseModel):
    """Single expense category in the budget breakdown."""

    category: str
    estimated_inr: float
    share_percent: float
    notes: str


class BudgetBreakdown(BaseModel):
    """Output schema for Agent 5: Budget Estimation Agent."""

    currency: str = "INR"
    user_budget_inr: float | None = None
    total_estimated_inr: float = 0.0
    per_person_inr: float = 0.0
    per_day_inr: float = 0.0
    within_budget: bool = True
    difference_inr: float | None = None
    warning_message: str | None = None
    note: str = (
        "Estimates are planning ranges based on destination tier, trip length, "
        "travellers, and preferences — not live quotes."
    )
    categories: list[BudgetCategory] = Field(default_factory=list)


class AgentTraceItem(BaseModel):
    """Execution status trace for each agent in the LangGraph workflow."""

    agent: str
    status: Literal["completed", "skipped", "warning", "error"]
    summary: str


class TravelPlanResponse(BaseModel):
    """Structured response returned by POST /api/plan."""

    thread_id: str
    status: Literal["completed", "validation_error", "error"]
    storage_mode: str
    request_summary: ParsedTravelDetails
    flights: FlightResults
    hotels: HotelResults
    itinerary: list[ItineraryDay] = Field(default_factory=list)
    attractions: list[AttractionItem] = Field(default_factory=list)
    food_recommendations: list[FoodRecommendation] = Field(default_factory=list)
    budget: BudgetBreakdown
    final_recommendation: str
    travel_tips: list[str] = Field(default_factory=list)
    errors: list[str] = Field(default_factory=list)
    agent_trace: list[AgentTraceItem] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict)


class ChatResponse(BaseModel):
    """Response returned by POST /api/chat."""

    thread_id: str
    reply: str
    storage_mode: str
    source: str
    error: str | None = None


class HealthResponse(BaseModel):
    """Response returned by GET /api/health."""

    status: str
    app_name: str
    version: str
    services: dict[str, Any]
    database_mode: str
