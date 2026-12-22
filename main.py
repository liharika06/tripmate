"""Root launcher for the TripMate AI FastAPI application.

Allows running the server via any of these commands:
- uvicorn app.main:app --reload
- uvicorn main:app --reload
- python main.py
"""

from app.main import app  # noqa: F401

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
