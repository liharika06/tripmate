"""Configuration management for TripMate AI.

Loads environment variables from a local `.env` file (when present) and exposes
typed helper properties so API keys are never hardcoded or exposed to the frontend.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

# Base directories for templates, static assets, and project root.
APP_DIR = Path(__file__).resolve().parent
BASE_DIR = APP_DIR.parent
TEMPLATES_DIR = APP_DIR / "templates"
STATIC_DIR = APP_DIR / "static"

# Load variables from project-root .env file without overriding OS env vars.
load_dotenv(BASE_DIR / ".env", override=False)


@dataclass(frozen=True)
class Settings:
    """Application settings read from environment variables."""

    app_name: str = "TripMate AI"
    app_version: str = "1.0.0"
    environment: str = os.getenv("ENVIRONMENT", "development")
    debug: bool = os.getenv("DEBUG", "false").lower() == "true"

    # External AI & data service API keys (kept strictly server-side).
    groq_api_key: str = os.getenv("GROQ_API_KEY", "").strip()
    groq_model: str = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile").strip()
    tavily_api_key: str = os.getenv("TAVILY_API_KEY", "").strip()
    aviationstack_api_key: str = os.getenv("AVIATIONSTACK_API_KEY", "").strip()

    # PostgreSQL connection string for LangGraph checkpointing.
    database_url: str = os.getenv("DATABASE_URL", "").strip()

    # HTTP timeout (seconds) for external API requests.
    api_timeout_seconds: float = float(os.getenv("API_TIMEOUT_SECONDS", "20"))

    @property
    def has_groq(self) -> bool:
        return bool(self.groq_api_key)

    @property
    def has_tavily(self) -> bool:
        return bool(self.tavily_api_key)

    @property
    def has_aviationstack(self) -> bool:
        return bool(self.aviationstack_api_key)

    @property
    def has_database(self) -> bool:
        return bool(self.database_url)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return a cached Settings instance for the application lifetime."""
    return Settings()
