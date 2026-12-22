# TripMate AI — Intelligent Multi-Agent Travel Planning System

TripMate AI is a modern, full-stack Generative AI travel planning web application built with **FastAPI**, **LangChain**, **LangGraph**, **Groq LLM**, **Tavily Search**, **AviationStack**, **PostgreSQL**, and **Jinja2**.

It was designed with clean code, modular separation of concerns, and beginner-friendly comments so students and developers can easily understand how multi-agent AI workflows work end to end.

---

## Key Features

- **Natural-language + Structured Trip Planning**: Enter a single sentence (e.g. *"Plan a 5-day trip to Goa for 2 people with a budget of ₹25,000…"*) or refine every field with the guided form.
- **6 Specialised LangGraph Agents**:
  1. **Travel Request Analysis Agent** (`app/agents/travel_agent.py`) — extracts & validates destination, dates, travellers, INR budget, and preferences.
  2. **Flight Research Agent** (`app/agents/flight_agent.py`) — queries **AviationStack API** and **never fabricates flight prices or availability**.
  3. **Hotel Research Agent** (`app/agents/hotel_agent.py`) — uses **Tavily Search** and clearly marks results as *researched web info (unverified live availability)*.
  4. **Itinerary Planning Agent** (`app/agents/itinerary_agent.py`) — uses **Groq LLM via LangChain** to build a day-by-day schedule (morning, afternoon, evening), attractions, and food recommendations.
  5. **Budget Estimation Agent** (`app/agents/budget_agent.py`) — computes transparent INR category totals deterministically and warns when estimates exceed your budget.
  6. **Final Recommendation Agent** (`app/agents/recommendation_agent.py`) — synthesises every agent's output into an organised plan and practical travel tips.
- **PostgreSQL + LangGraph Checkpointing**: Persists workflow state and conversation memory under unique `thread_id`s. Automatically falls back to LangGraph's `MemorySaver` when PostgreSQL isn't configured for local testing.
- **Responsive Glassmorphism UI**: Soft blue/purple/white theme, interactive loading progress tracker, follow-up chat panel, Markdown download, and print-to-PDF support.

---

## Folder Structure

```text
TripMate-AI/
├── app/
│   ├── __init__.py
│   ├── main.py                  # FastAPI app & REST/HTML endpoints
│   ├── config.py                # Environment variable configuration
│   ├── schemas.py               # Pydantic request & response validation
│   ├── agents/
│   │   ├── state.py             # Shared LangGraph TypedDict state
│   │   ├── travel_agent.py      # Agent 1: Request Analysis
│   │   ├── flight_agent.py      # Agent 2: Flight Research (AviationStack)
│   │   ├── hotel_agent.py       # Agent 3: Hotel Research (Tavily)
│   │   ├── itinerary_agent.py   # Agent 4: Itinerary Planning (Groq)
│   │   ├── budget_agent.py      # Agent 5: Budget Estimation (INR)
│   │   └── recommendation_agent.py # Agent 6: Final Synthesis
│   ├── workflows/
│   │   └── graph.py             # LangGraph StateGraph & conditional routing
│   ├── services/
│   │   ├── groq_service.py      # LangChain ChatGroq client
│   │   ├── tavily_service.py    # Tavily search client
│   │   └── aviation_service.py  # AviationStack flight lookup client
│   ├── database/
│   │   └── db.py                # PostgresSaver + MemorySaver fallback
│   ├── templates/
│   │   ├── base.html            # Shared navbar & footer
│   │   ├── index.html           # Homepage
│   │   └── plan.html            # Planning & Results Dashboard
│   └── static/
│       ├── css/style.css        # Modern glassmorphism styles + print CSS
│       ├── js/app.js            # Interactive UI, API calls, export & chat
│       └── images/              # Local SVG travel artwork
├── tests/
│   ├── test_agents.py           # Agent & parser unit tests
│   └── test_api.py              # FastAPI endpoint tests
├── .env.example
├── .gitignore
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── main.py                      # Thin root launcher
└── README.md
```

---

## Step-by-Step Local Setup (Beginner Friendly)

### 1. Create and activate a virtual environment
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```
*(On macOS/Linux: `source venv/bin/activate`)*

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure environment variables
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
Open `.env` and fill in your API keys (all keys stay strictly on the backend):
```env
GROQ_API_KEY=your_groq_key
TAVILY_API_KEY=your_tavily_key
AVIATIONSTACK_API_KEY=your_aviationstack_key
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tripmate
```

> **Testing without keys or PostgreSQL:**
> You can still start the app right away!
> - If `DATABASE_URL` is blank or unreachable, TripMate AI uses LangGraph's in-memory `MemorySaver` fallback.
> - If `AVIATIONSTACK_API_KEY` or `TAVILY_API_KEY` is blank, those cards honestly report unavailability instead of inventing fake data.
> - If `GROQ_API_KEY` is blank, the planner runs in transparent template mode (budget math and input validation still work normally).

### 4. Run the development server
```bash
uvicorn app.main:app --reload
```
*(Or `python main.py`)*

Open your browser:
- Homepage: http://localhost:8000
- Travel Planner: http://localhost:8000/plan
- Interactive API Docs: http://localhost:8000/docs
- Health Check: http://localhost:8000/api/health

### 5. Run tests
```bash
pytest -v
```

---

## Run with Docker Compose (FastAPI + PostgreSQL)

1. Ensure `.env` exists (copied from `.env.example`).
2. Start both services:
```bash
docker compose up --build
```
3. Visit http://localhost:8000.

PostgreSQL checkpoint tables are created automatically on startup via `PostgresSaver.setup()`.

---

## API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/` | Render TripMate AI homepage |
| `GET` | `/plan` | Render Travel Planning & Results Dashboard |
| `GET` | `/api/destinations` | List curated popular destinations |
| `POST` | `/api/plan` | Run the 6-agent LangGraph workflow |
| `POST` | `/api/plan/stream` | Stream real-time per-agent SSE progress |
| `GET` | `/api/threads/{thread_id}` | Retrieve saved checkpointed thread state |
| `POST` | `/api/chat` | Continue conversation using saved `thread_id` |
| `GET` | `/api/health` | Check service configuration & database mode |

---

## React + Vite + Tailwind CSS Frontend (`frontend/`)

A modern React SaaS frontend lives in `frontend/` using **Vite**, **Tailwind CSS**, and **Lucide React**. It includes:
- Landing Page ("Your Journey, Powered by AI.") with destination photography, Features, and How It Works
- Dual-mode Trip Planning Dashboard (Natural Language + Structured Form with currency & accommodation options)
- Real-time **AI Agent Processing Screen** powered by `POST /api/plan/stream` (SSE)
- Tabbed Travel Plan Results Dashboard (Overview, Itinerary, Flights, Hotels, Budget, AI Follow-up Chat)
- Saved Trips History drawer (`localStorage`), Markdown export, and Print-to-PDF

### Run the React Frontend locally
```powershell
cd frontend
npm install
npm run dev
```
Then open http://localhost:5173 (proxies `/api` and `/static` directly to FastAPI on `http://localhost:8000`).

---

## Data Transparency & Safety

- **No fake flight prices or availability**: Standard AviationStack endpoints provide flight schedules/status, not live ticket fares. TripMate AI explicitly flags missing fare data.
- **No unverified hotel claims**: Hotel suggestions from Tavily are always labeled as web-researched information requiring verification before booking.
- **Secret protection**: `.env` is ignored by `.gitignore`, and no API keys are ever sent to browser JavaScript.

---

## Customising Destination Artwork

The project ships with lightweight custom vector artwork in `app/static/images/*.svg` so the site looks crisp offline with zero broken links. To use your own high-resolution photos, drop `.jpg`/`.png` files into `app/static/images/` and update the image paths in `app/main.py` (`POPULAR_DESTINATIONS`) and `app/templates/index.html`.
