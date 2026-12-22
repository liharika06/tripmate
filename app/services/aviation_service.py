"""AviationStack flight research service.

Strict accuracy rules:
- Only return verified flight fields from the AviationStack API response.
- Never invent flight numbers, schedules, availability, or ticket prices.
- Clearly inform users when the API key is missing, rate-limited, or when
  AviationStack does not expose matching routes or live ticket fares.
"""

from __future__ import annotations

import logging
from typing import Any

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

# AviationStack free tier supports HTTP; HTTPS requires a paid plan.
AVIATIONSTACK_FLIGHTS_URL = "http://api.aviationstack.com/v1/flights"

# Common Indian & international city-to-IATA mapping to improve AviationStack queries.
CITY_TO_IATA: dict[str, str] = {
    "delhi": "DEL",
    "new delhi": "DEL",
    "mumbai": "BOM",
    "bombay": "BOM",
    "bengaluru": "BLR",
    "bangalore": "BLR",
    "hyderabad": "HYD",
    "chennai": "MAA",
    "kolkata": "CCU",
    "pune": "PNQ",
    "ahmedabad": "AMD",
    "jaipur": "JAI",
    "kochi": "COK",
    "cochin": "COK",
    "goa": "GOI",
    "panaji": "GOI",
    "mopa": "GOX",
    "north goa": "GOX",
    "south goa": "GOI",
    "trivandrum": "TRV",
    "thiruvananthapuram": "TRV",
    "lucknow": "LKO",
    "varanasi": "VNS",
    "amritsar": "ATQ",
    "chandigarh": "IXC",
    "srinagar": "SXR",
    "leh": "IXL",
    "ladakh": "IXL",
    "guwahati": "GAU",
    "bhubaneswar": "BBI",
    "indore": "IDR",
    "nagpur": "NAG",
    "udaipur": "UDR",
    "jodhpur": "JDH",
    "manali": "KUU",
    "kullu": "KUU",
    "shimla": "SLV",
    "dehradun": "DED",
    "rishikesh": "DED",
    "dubai": "DXB",
    "singapore": "SIN",
    "bangkok": "BKK",
    "london": "LHR",
    "paris": "CDG",
    "tokyo": "HND",
    "bali": "DPS",
    "maldives": "MLE",
    "male": "MLE",
    "kuala lumpur": "KUL",
    "colombo": "CMB",
    "kathmandu": "KTM",
    "new york": "JFK",
}


def resolve_iata_code(city: str | None) -> str | None:
    """Resolve a city name or 3-letter airport code to an uppercase IATA code."""
    if not city:
        return None
    cleaned = city.strip()
    if len(cleaned) == 3 and cleaned.isalpha():
        return cleaned.upper()
    lowered = cleaned.lower()
    if lowered in CITY_TO_IATA:
        return CITY_TO_IATA[lowered]
    for key, code in CITY_TO_IATA.items():
        if key in lowered or lowered in key:
            return code
    return None


class AviationServiceError(Exception):
    """User-friendly error raised when AviationStack API requests fail."""


class AviationService:
    """Client for AviationStack flight status/schedule lookup."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return self.settings.has_aviationstack

    def search_flights(
        self,
        *,
        departure_city: str | None,
        destination: str,
        limit: int = 5,
    ) -> tuple[list[dict[str, Any]], str]:
        """Query AviationStack flights using IATA codes.

        Returns a tuple of (normalized_flights, note_message).
        Never invents prices or flights.
        """
        if not self.is_configured:
            raise AviationServiceError(
                "AVIATIONSTACK_API_KEY is not configured. Add it to your .env file to check live flight schedules."
            )

        dep_iata = resolve_iata_code(departure_city)
        arr_iata = resolve_iata_code(destination)

        if not arr_iata:
            return (
                [],
                f"Could not map destination '{destination}' to a supported airport IATA code for AviationStack lookup.",
            )

        params: dict[str, Any] = {
            "access_key": self.settings.aviationstack_api_key,
            "arr_iata": arr_iata,
            "limit": limit,
        }
        if dep_iata:
            params["dep_iata"] = dep_iata

        try:
            with httpx.Client(timeout=self.settings.api_timeout_seconds) as client:
                response = client.get(AVIATIONSTACK_FLIGHTS_URL, params=params)
        except httpx.TimeoutException as exc:
            raise AviationServiceError(
                "AviationStack API request timed out. Please try again."
            ) from exc
        except httpx.RequestError as exc:
            logger.warning("AviationStack connection error: %s", exc)
            raise AviationServiceError(
                "Could not connect to AviationStack API. Check your internet connection."
            ) from exc

        if response.status_code == 429:
            raise AviationServiceError(
                "AviationStack API rate limit reached. Try again later."
            )
        if response.status_code >= 400:
            raise AviationServiceError(
                f"AviationStack API returned HTTP {response.status_code}."
            )

        payload = response.json()
        if "error" in payload and payload["error"]:
            err = payload["error"]
            err_msg = err.get("message") or err.get("info") or "Unknown API error."
            err_code = err.get("code") or ""
            if "access_key" in str(err_code).lower():
                raise AviationServiceError("Invalid AVIATIONSTACK_API_KEY.")
            if "usage_limit" in str(err_code).lower() or "limit" in str(err_code).lower():
                raise AviationServiceError(
                    "AviationStack monthly API usage limit has been reached."
                )
            raise AviationServiceError(f"AviationStack error: {err_msg}")

        records = payload.get("data") or []
        normalized: list[dict[str, Any]] = []
        for item in records[:limit]:
            airline_info = item.get("airline") or {}
            flight_info = item.get("flight") or {}
            dep_info = item.get("departure") or {}
            arr_info = item.get("arrival") or {}

            airline_name = airline_info.get("name") or "Unknown Airline"
            normalized.append(
                {
                    "airline": airline_name,
                    "flight_number": flight_info.get("iata") or flight_info.get("number"),
                    "departure_airport": dep_info.get("airport"),
                    "departure_iata": dep_info.get("iata"),
                    "departure_time": dep_info.get("scheduled"),
                    "arrival_airport": arr_info.get("airport"),
                    "arrival_iata": arr_info.get("iata"),
                    "arrival_time": arr_info.get("scheduled"),
                    "status": item.get("flight_status"),
                    # AviationStack does NOT return ticket prices; never fabricate one.
                    "price_inr": None,
                    "verified": True,
                }
            )

        if not normalized:
            route = f"{dep_iata} -> {arr_iata}" if dep_iata else f"arriving at {arr_iata}"
            return (
                [],
                f"No live flights were returned by AviationStack for {route}. "
                "The free tier mainly covers active/recent schedules and does not include live ticket fares.",
            )

        route_label = f"{dep_iata} → {arr_iata}" if dep_iata else f"arrivals at {arr_iata}"
        return (
            normalized,
            f"Showing {len(normalized)} verified flight schedule record(s) from AviationStack for {route_label}. "
            "Ticket prices are not provided by AviationStack — verify live fares on airline websites.",
        )
