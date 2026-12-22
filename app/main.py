"""FastAPI application entry point for TripMate AI.

Routes:
- GET  /            Homepage (Jinja2 template)
- GET  /plan        Travel Planning & Results Dashboard (Jinja2 template)
- POST /api/plan    Execute the 6-agent LangGraph travel planning workflow
- POST /api/chat    Continue an existing travel conversation via thread_id
- GET  /api/health  Application, API key, and database health check
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.config import STATIC_DIR, TEMPLATES_DIR, get_settings
from app.database.db import checkpoint_manager
from app.schemas import (
    ChatRequest,
    ChatResponse,
    HealthResponse,
    TravelPlanRequest,
    TravelPlanResponse,
)
from app.workflows.graph import (
    continue_travel_chat,
    get_thread_state,
    get_travel_graph,
    run_travel_plan_workflow,
    stream_travel_plan_workflow,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

settings = get_settings()

# Popular destinations rendered on the homepage and quick-pick chips on /plan.
POPULAR_DESTINATIONS: list[dict[str, str]] = [
    {
        "name": "Goa",
        "region": "West India",
        "tagline": "Golden beaches, water sports, coastal shacks & unforgettable sunsets.",
        "budget_hint": "₹18k–₹30k",
        "duration": "4–5 Days",
        "image": "/static/images/dest-goa.svg",
        "badge": "Beaches & Sunset",
        "prompt": "Plan a 5-day trip to Goa for 2 people with a budget of ₹25,000. I like beaches, adventure activities, local food, and beautiful sunset locations.",
    },
    {
        "name": "Manali",
        "region": "Himachal Pradesh",
        "tagline": "Snow-kissed Himalayan valleys, mountain cafes, trekking & river views.",
        "budget_hint": "₹20k–₹35k",
        "duration": "4–5 Days",
        "image": "/static/images/dest-manali.svg",
        "badge": "Mountains & Trek",
        "prompt": "Plan a 5-day trip to Manali from Delhi for 2 people with a budget of ₹28,000. We love mountains, adventure activities, nature, and cozy cafes.",
    },
    {
        "name": "Kerala",
        "region": "South India",
        "tagline": "Mirror-like Alleppey backwaters, Munnar tea hills & authentic spice cuisine.",
        "budget_hint": "₹22k–₹40k",
        "duration": "5–6 Days",
        "image": "/static/images/dest-kerala.svg",
        "badge": "Backwaters & Nature",
        "prompt": "Plan a 5-day trip to Kerala for 2 people with a budget of ₹32,000. We want backwaters, nature, relaxation, and local food.",
    },
    {
        "name": "Jaipur",
        "region": "Rajasthan",
        "tagline": "Royal sandstone palaces, vibrant bazaars, forts & rich Rajasthani heritage.",
        "budget_hint": "₹15k–₹28k",
        "duration": "3–4 Days",
        "image": "/static/images/dest-jaipur.svg",
        "badge": "Heritage & Culture",
        "prompt": "Plan a 4-day trip to Jaipur from Mumbai for 2 people with a budget of ₹22,000. Interested in heritage, culture, shopping, and local food.",
    },
    {
        "name": "Ladakh",
        "region": "Northern Himalayas",
        "tagline": "High-altitude alpine lakes, dramatic mountain passes & serene monasteries.",
        "budget_hint": "₹35k–₹55k",
        "duration": "6–7 Days",
        "image": "/static/images/dest-ladakh.svg",
        "badge": "High Adventure",
        "prompt": "Plan a 6-day trip to Ladakh from Delhi for 2 people with a budget of ₹45,000. We love adventure, photography, mountains, and scenic landscapes.",
    },
    {
        "name": "Rishikesh",
        "region": "Uttarakhand",
        "tagline": "River rafting thrills, tranquil Ganga aarti & yoga retreats by the foothills.",
        "budget_hint": "₹10k–₹18k",
        "duration": "3 Days",
        "image": "/static/images/dest-rishikesh.svg",
        "badge": "Spiritual & Thrills",
        "prompt": "Plan a 3-day trip to Rishikesh from Delhi for 3 friends with a budget of ₹15,000. Interested in adventure, rafting, spiritual places, and street food.",
    },
]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize LangGraph + PostgreSQL checkpointer (or fallback) on startup."""
    mode = checkpoint_manager.initialize()
    logger.info("TripMate AI started | storage_mode=%s", mode)
    # Warm up compiled graph so first user request is snappy.
    try:
        get_travel_graph()
    except Exception as exc:
        logger.warning("Graph warm-up skipped: %s", exc)
    yield
    checkpoint_manager.close()
    logger.info("TripMate AI shutting down cleanly.")


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Intelligent Multi-Agent Travel Planning and Recommendation System "
        "powered by FastAPI, LangChain, LangGraph, Groq, Tavily, AviationStack, and PostgreSQL."
    ),
    lifespan=lifespan,
)

# Enable CORS so the React/Vite frontend (e.g. localhost:5173) can call the API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static assets and configure Jinja2 templates.
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    """Return beginner-friendly validation error messages for invalid API requests."""
    messages: list[str] = []
    for err in exc.errors():
        loc = ".".join(str(part) for part in err.get("loc", []) if part != "body")
        msg = err.get("msg", "Invalid input")
        if msg.startswith("Value error, "):
            msg = msg.replace("Value error, ", "", 1)
        messages.append(f"{loc}: {msg}" if loc else msg)
    return JSONResponse(
        status_code=422,
        content={
            "status": "validation_error",
            "message": " ".join(messages) or "Please check your travel request details.",
            "errors": messages,
        },
    )


@app.get("/", response_class=HTMLResponse, tags=["Pages"])
async def home_page(request: Request) -> HTMLResponse:
    """Render the TripMate AI homepage."""
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={
            "app_name": settings.app_name,
            "active_page": "home",
            "destinations": POPULAR_DESTINATIONS,
        },
    )


@app.get("/plan", response_class=HTMLResponse, tags=["Pages"])
async def plan_page(request: Request) -> HTMLResponse:
    """Render the Travel Planning & Results Dashboard."""
    prefill_prompt = request.query_params.get("prompt", "").strip()
    prefill_dest = request.query_params.get("destination", "").strip()
    return templates.TemplateResponse(
        request=request,
        name="plan.html",
        context={
            "app_name": settings.app_name,
            "active_page": "plan",
            "prefill_prompt": prefill_prompt,
            "prefill_dest": prefill_dest,
            "destinations": POPULAR_DESTINATIONS,
            "service_status": {
                "groq": settings.has_groq,
                "tavily": settings.has_tavily,
                "aviationstack": settings.has_aviationstack,
                "database": checkpoint_manager.storage_mode == "postgresql",
            },
        },
    )


@app.get("/api/health", response_model=HealthResponse, tags=["System"])
async def health_check() -> HealthResponse:
    """Return application health, external service configuration flags, and DB mode."""
    current_settings = get_settings()
    return HealthResponse(
        status="ok",
        app_name=current_settings.app_name,
        version=current_settings.app_version,
        database_mode=checkpoint_manager.storage_mode,
        services={
            "groq_llm": {
                "configured": current_settings.has_groq,
                "model": current_settings.groq_model,
            },
            "tavily_search": {
                "configured": current_settings.has_tavily,
            },
            "aviationstack_flights": {
                "configured": current_settings.has_aviationstack,
            },
            "postgresql_checkpointing": {
                "configured": current_settings.has_database,
                "active_mode": checkpoint_manager.storage_mode,
                "detail": checkpoint_manager.detail,
            },
        },
    )


@app.get("/api/destinations", tags=["System"])
async def list_destinations() -> dict[str, Any]:
    """Return curated popular destinations for the React & Jinja2 frontends."""
    return {"destinations": POPULAR_DESTINATIONS}


@app.post("/api/plan", response_model=TravelPlanResponse, tags=["Planning"])
async def generate_travel_plan(payload: TravelPlanRequest) -> TravelPlanResponse:
    """Run the 6-agent LangGraph travel planning workflow and return the full plan."""
    try:
        return run_travel_plan_workflow(payload)
    except Exception as exc:
        logger.exception("Unhandled workflow error in /api/plan: %s", exc)
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while generating your travel plan. Please try again.",
        ) from exc


@app.post("/api/plan/stream", tags=["Planning"])
async def stream_travel_plan(payload: TravelPlanRequest) -> StreamingResponse:
    """Stream real-time LangGraph agent updates via Server-Sent Events (SSE)."""
    return StreamingResponse(
        stream_travel_plan_workflow(payload),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/api/threads/{thread_id}", tags=["Planning"])
async def get_saved_thread(thread_id: str) -> dict[str, Any]:
    """Retrieve saved checkpointed conversation state and plan summary by thread_id."""
    state = get_thread_state(thread_id)
    if state is None:
        raise HTTPException(status_code=404, detail="No saved trip found for this thread ID.")
    return state


@app.post("/api/chat", response_model=ChatResponse, tags=["Planning"])
async def chat_follow_up(payload: ChatRequest) -> ChatResponse:
    """Continue an existing travel planning conversation using thread_id memory."""
    try:
        result: dict[str, Any] = continue_travel_chat(
            thread_id=payload.thread_id,
            message=payload.message,
        )
        return ChatResponse(**result)
    except Exception as exc:
        logger.exception("Unhandled error in /api/chat: %s", exc)
        raise HTTPException(
            status_code=500,
            detail="Could not process your follow-up message right now. Please try again.",
        ) from exc
