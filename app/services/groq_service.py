"""Groq LLM service powered by LangChain ChatGroq.

Handles:
- Checking whether GROQ_API_KEY is configured.
- Invoking Groq models with consistent error and rate-limit handling.
- Extracting JSON objects safely from LLM responses.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any

from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage

from app.config import get_settings

logger = logging.getLogger(__name__)


class GroqServiceError(Exception):
    """User-friendly error raised when Groq LLM calls fail."""


class GroqService:
    """Thin wrapper around LangChain's ChatGroq client."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return self.settings.has_groq

    def _build_client(self, temperature: float = 0.4, max_tokens: int = 2048) -> Any:
        if not self.is_configured:
            raise GroqServiceError(
                "GROQ_API_KEY is not configured. Add it to your .env file to enable AI generation."
            )
        try:
            from langchain_groq import ChatGroq
        except ImportError as exc:
            raise GroqServiceError(
                "langchain-groq package is not installed. Run: pip install -r requirements.txt"
            ) from exc

        return ChatGroq(
            api_key=self.settings.groq_api_key,
            model=self.settings.groq_model,
            temperature=temperature,
            max_tokens=max_tokens,
            timeout=self.settings.api_timeout_seconds,
            max_retries=2,
        )

    def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        temperature: float = 0.4,
        max_tokens: int = 2048,
    ) -> str:
        """Send a system + user prompt to Groq and return plain text."""
        messages: list[BaseMessage] = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt),
        ]
        return self.generate_from_messages(
            messages, temperature=temperature, max_tokens=max_tokens
        )

    def generate_from_messages(
        self,
        messages: list[BaseMessage],
        *,
        temperature: float = 0.4,
        max_tokens: int = 2048,
    ) -> str:
        """Send a list of LangChain messages to Groq with friendly error handling."""
        client = self._build_client(temperature=temperature, max_tokens=max_tokens)
        try:
            response = client.invoke(messages)
            content = getattr(response, "content", "")
            if isinstance(content, list):
                text = " ".join(
                    part.get("text", "") if isinstance(part, dict) else str(part)
                    for part in content
                ).strip()
            else:
                text = str(content).strip()
            if not text:
                raise GroqServiceError("Groq returned an empty response.")
            return text
        except GroqServiceError:
            raise
        except Exception as exc:
            message = str(exc)
            lowered = message.lower()
            logger.warning("Groq API call failed: %s", message)
            if "429" in lowered or "rate limit" in lowered or "rate_limit" in lowered:
                raise GroqServiceError(
                    "Groq API rate limit reached. Please wait a moment and try again."
                ) from exc
            if "401" in lowered or "invalid_api_key" in lowered or "authentication" in lowered:
                raise GroqServiceError(
                    "Invalid GROQ_API_KEY. Please check your .env configuration."
                ) from exc
            if "timeout" in lowered or "timed out" in lowered:
                raise GroqServiceError(
                    "Groq LLM request timed out. Please try again."
                ) from exc
            raise GroqServiceError(
                f"Groq LLM error: {message[:220]}"
            ) from exc

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        temperature: float = 0.2,
        max_tokens: int = 2048,
    ) -> dict[str, Any]:
        """Request a JSON response from Groq and parse it robustly."""
        raw = self.generate_text(
            system_prompt=system_prompt
            + "\nRespond with valid JSON ONLY. Do not wrap in markdown or add commentary.",
            user_prompt=user_prompt,
            temperature=temperature,
            max_tokens=max_tokens,
        )
        return extract_json_object(raw)


def extract_json_object(raw_text: str) -> dict[str, Any]:
    """Safely extract the first JSON object from an LLM text response."""
    cleaned = raw_text.strip()

    # Strip ```json ... ``` fences if the model included them anyway.
    fenced = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, flags=re.DOTALL)
    if fenced:
        cleaned = fenced.group(1).strip()

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    # Fallback: locate outermost braces.
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        try:
            parsed = json.loads(cleaned[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError as exc:
            raise GroqServiceError("Could not parse structured JSON from Groq response.") from exc

    raise GroqServiceError("Groq response did not contain valid JSON.")
