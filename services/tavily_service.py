"""Tavily Web Search service for hotel, attraction, and local food research.

All returned items are explicitly treated as web-researched information rather
than verified live booking availability.
"""

from __future__ import annotations

import logging
from typing import Any

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

TAVILY_SEARCH_URL = "https://api.tavily.com/search"


class TavilyServiceError(Exception):
    """User-friendly error raised when Tavily API requests fail."""


class TavilyService:
    """Client for Tavily REST Search API."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return self.settings.has_tavily

    def search(
        self,
        query: str,
        *,
        max_results: int = 5,
        search_depth: str = "basic",
    ) -> list[dict[str, Any]]:
        """Execute a Tavily search query and return normalized result items."""
        if not self.is_configured:
            raise TavilyServiceError(
                "TAVILY_API_KEY is not configured. Add it to your .env file for live hotel and travel research."
            )

        payload = {
            "api_key": self.settings.tavily_api_key,
            "query": query,
            "search_depth": search_depth,
            "max_results": max_results,
            "include_answer": False,
        }

        try:
            with httpx.Client(timeout=self.settings.api_timeout_seconds) as client:
                response = client.post(TAVILY_SEARCH_URL, json=payload)
        except httpx.TimeoutException as exc:
            raise TavilyServiceError("Tavily search timed out. Please try again.") from exc
        except httpx.RequestError as exc:
            logger.warning("Tavily connection error: %s", exc)
            raise TavilyServiceError(
                "Could not reach Tavily search service. Check your internet connection."
            ) from exc

        if response.status_code == 401:
            raise TavilyServiceError("Invalid TAVILY_API_KEY. Please verify your .env file.")
        if response.status_code == 429:
            raise TavilyServiceError("Tavily API rate limit reached. Please retry shortly.")
        if response.status_code >= 400:
            raise TavilyServiceError(
                f"Tavily search returned HTTP {response.status_code}."
            )

        data = response.json()
        raw_results = data.get("results", []) or []
        results: list[dict[str, Any]] = []
        for item in raw_results:
            results.append(
                {
                    "title": (item.get("title") or "Untitled Result").strip(),
                    "url": (item.get("url") or "").strip() or None,
                    "content": (item.get("content") or "").strip(),
                    "score": item.get("score"),
                }
            )
        return results
