"""PostgreSQL connection & LangGraph checkpointing manager.

- Uses `PostgresSaver` (`langgraph-checkpoint-postgres`) when `DATABASE_URL` is
  configured and reachable.
- Gracefully falls back to LangGraph's in-memory `MemorySaver` during local
  development when PostgreSQL is not configured, and clearly reports the active
  storage mode so there are no hidden surprises.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any

from langgraph.checkpoint.memory import MemorySaver

from app.config import get_settings

logger = logging.getLogger(__name__)


class CheckpointManager:
    """Manages the active LangGraph checkpointer lifecycle."""

    def __init__(self) -> None:
        self._checkpointer: Any = MemorySaver()
        self._storage_mode: str = "memory_fallback"
        self._pool: Any = None
        self._initialized: bool = False
        self._detail: str = "Using in-memory development fallback (DATABASE_URL not configured)."

    @property
    def checkpointer(self) -> Any:
        return self._checkpointer

    @property
    def storage_mode(self) -> str:
        return self._storage_mode

    @property
    def detail(self) -> str:
        return self._detail

    def initialize(self) -> str:
        """Initialize PostgreSQL checkpointing if configured, else fall back cleanly."""
        if self._initialized:
            return self._storage_mode

        settings = get_settings()
        self._initialized = True

        if not settings.has_database:
            self._checkpointer = MemorySaver()
            self._storage_mode = "memory_fallback"
            self._detail = (
                "DATABASE_URL is not set — using LangGraph MemorySaver (development fallback). "
                "Data persists only while the server stays running."
            )
            logger.info(self._detail)
            return self._storage_mode

        try:
            from langgraph.checkpoint.postgres import PostgresSaver
            from psycopg_pool import ConnectionPool

            pool = ConnectionPool(
                conninfo=settings.database_url,
                max_size=10,
                kwargs={"autocommit": True, "prepare_threshold": 0},
                open=True,
            )
            saver = PostgresSaver(pool)
            saver.setup()

            self._pool = pool
            self._checkpointer = saver
            self._storage_mode = "postgresql"
            self._detail = "Connected to PostgreSQL with LangGraph PostgresSaver checkpointing."
            logger.info(self._detail)
        except Exception as exc:
            logger.warning(
                "Could not connect to PostgreSQL (%s). Falling back to MemorySaver.",
                exc,
            )
            self._checkpointer = MemorySaver()
            self._storage_mode = "memory_fallback"
            self._detail = (
                f"PostgreSQL unavailable ({str(exc)[:140]}). "
                "Using LangGraph MemorySaver fallback for this session."
            )

        return self._storage_mode

    def close(self) -> None:
        """Close the PostgreSQL connection pool on application shutdown."""
        if self._pool is not None:
            try:
                self._pool.close()
                logger.info("Closed PostgreSQL connection pool.")
            except Exception as exc:
                logger.warning("Error closing PostgreSQL pool: %s", exc)
            finally:
                self._pool = None


# Singleton manager shared across the FastAPI app.
checkpoint_manager = CheckpointManager()


def generate_thread_id() -> str:
    """Create a unique conversation thread identifier."""
    return f"trip-{uuid.uuid4().hex[:16]}"
