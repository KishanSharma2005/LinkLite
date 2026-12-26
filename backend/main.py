import logging
import os
import threading
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

import crud
import models
import schemas
from database import Base, engine, get_db

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("linklite")

BASE_URL = os.getenv("BASE_URL", "http://localhost:8000").rstrip("/")
RAW_CORS_ORIGINS = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
CORS_ORIGINS = [origin.strip() for origin in RAW_CORS_ORIGINS.split(",") if origin.strip()]

RATE_LIMIT_MAX_REQUESTS = 20
RATE_LIMIT_WINDOW_SECONDS = 60


class InMemoryRateLimiter:
    """Lightweight sliding-window rate limiter kept solely in memory (never persisted)."""

    def __init__(self, max_requests: int, window_seconds: int):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, client_key: str) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits[client_key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - bucket[0])))
                return False, retry_after
            bucket.append(now)
            return True, 0


shorten_rate_limiter = InMemoryRateLimiter(
    max_requests=RATE_LIMIT_MAX_REQUESTS,
    window_seconds=RATE_LIMIT_WINDOW_SECONDS,
)


def serialize_url(url_record: models.URL) -> schemas.URLResponse:
    """Convert a SQLAlchemy URL object into a URLResponse with a computed short_url."""
    return schemas.URLResponse(
        id=url_record.id,
        original_url=url_record.original_url,
        short_code=url_record.short_code,
        short_url=f"{BASE_URL}/{url_record.short_code}",
        created_at=url_record.created_at,
        click_count=url_record.click_count,
        is_active=url_record.is_active,
    )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite tables on application startup."""
    Base.metadata.create_all(bind=engine)
    logger.info("LinkLite API ready. Base URL: %s", BASE_URL)
    yield


app = FastAPI(
    title="LinkLite API",
    description="REST API for LinkLite — Shorten Links. Share Smarter.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    """Return user-friendly 422 validation errors."""
    messages = []
    for err in exc.errors():
        msg = err.get("msg", "Invalid input.")
        if msg.startswith("Value error, "):
            msg = msg.replace("Value error, ", "", 1)
        messages.append(msg)
    detail = " ".join(messages) if messages else "Invalid request data."
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": detail},
    )


@app.exception_handler(Exception)
async def generic_exception_handler(_request: Request, exc: Exception):
    """Log unexpected errors server-side without leaking internal details to clients."""
    logger.exception("Unhandled server error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred. Please try again later."},
    )


@app.get("/api/health", response_model=schemas.HealthResponse, tags=["System"])
def health_check(db: Session = Depends(get_db)):
    """Check API and database connectivity."""
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        logger.exception("Database health check failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is unavailable.",
        )
    return schemas.HealthResponse(status="ok", service="LinkLite API", database=db_status)


@app.post(
    "/api/shorten",
    response_model=schemas.URLResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["URLs"],
)
def shorten_url(
    payload: schemas.ShortenRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """Create a new shortened URL with optional custom alias (20 req/min per client)."""
    client_host = request.client.host if request.client else "unknown"
    allowed, retry_after = shorten_rate_limiter.check(client_host)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded. Please wait {retry_after} seconds and try again.",
            headers={"Retry-After": str(retry_after)},
        )

    try:
        url_record = crud.create_short_url(
            db=db,
            original_url=payload.original_url,
            custom_alias=payload.custom_alias,
        )
    except crud.DuplicateAliasError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    return serialize_url(url_record)


@app.get("/api/urls", response_model=schemas.URLListResponse, tags=["URLs"])
def get_urls(
    search: Optional[str] = Query(default=None, description="Search by original URL or short code."),
    sort_by: Literal["created_at", "clicks"] = Query(default="created_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    db: Session = Depends(get_db),
):
    """List all shortened URLs with optional search and sorting."""
    records = crud.list_urls(db=db, search=search, sort_by=sort_by, order=order)
    items = [serialize_url(record) for record in records]
    return schemas.URLListResponse(items=items, total=len(items))


@app.get("/api/analytics/overview", response_model=schemas.OverviewResponse, tags=["Analytics"])
def analytics_overview(db: Session = Depends(get_db)):
    """Get aggregate dashboard analytics calculated from live database records."""
    data = crud.get_overview_analytics(db=db)
    return schemas.OverviewResponse(
        total_links=data["total_links"],
        total_clicks=data["total_clicks"],
        active_links=data["active_links"],
        average_clicks=data["average_clicks"],
        most_popular_url=serialize_url(data["most_popular_url"]) if data["most_popular_url"] else None,
        recent_urls=[serialize_url(u) for u in data["recent_urls"]],
        popular_urls=[serialize_url(u) for u in data["popular_urls"]],
        daily_clicks=[schemas.DailyClickPoint(**point) for point in data["daily_clicks"]],
    )


@app.get("/api/analytics/{url_id}", response_model=schemas.URLAnalyticsResponse, tags=["Analytics"])
def analytics_for_url(url_id: int, db: Session = Depends(get_db)):
    """Get daily click breakdown and recent click events for a specific URL."""
    url_record = crud.get_url_by_id(db=db, url_id=url_id)
    if url_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shortened URL not found.",
        )
    daily_clicks = crud.get_daily_clicks(db=db, days=14, url_id=url_id)
    recent_clicks = crud.get_recent_clicks(db=db, url_id=url_id, limit=20)
    return schemas.URLAnalyticsResponse(
        url=serialize_url(url_record),
        daily_clicks=[schemas.DailyClickPoint(**point) for point in daily_clicks],
        recent_clicks=[schemas.ClickAnalyticsItem.model_validate(c) for c in recent_clicks],
    )


@app.get(
    "/api/analytics/{url_id}/clicks",
    response_model=schemas.ClickHistoryResponse,
    tags=["Analytics"],
)
def click_history_for_url(url_id: int, db: Session = Depends(get_db)):
    """Get full click history for a specific URL."""
    url_record = crud.get_url_by_id(db=db, url_id=url_id)
    if url_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shortened URL not found.",
        )
    clicks = crud.get_all_clicks(db=db, url_id=url_id)
    return schemas.ClickHistoryResponse(
        url=serialize_url(url_record),
        total_clicks=len(clicks),
        clicks=[schemas.ClickAnalyticsItem.model_validate(c) for c in clicks],
    )


@app.get("/api/urls/{url_id}", response_model=schemas.URLResponse, tags=["URLs"])
def get_url(url_id: int, db: Session = Depends(get_db)):
    """Fetch details for a single shortened URL."""
    url_record = crud.get_url_by_id(db=db, url_id=url_id)
    if url_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shortened URL not found.",
        )
    return serialize_url(url_record)


@app.delete("/api/urls/{url_id}", response_model=schemas.DeleteResponse, tags=["URLs"])
def delete_url(url_id: int, db: Session = Depends(get_db)):
    """Delete a shortened URL and its associated click analytics."""
    deleted = crud.delete_url(db=db, url_id=url_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shortened URL not found.",
        )
    return schemas.DeleteResponse(message="URL deleted successfully.", id=url_id)


@app.get("/{short_code}", include_in_schema=False)
def redirect_to_original(short_code: str, request: Request, db: Session = Depends(get_db)):
    """Redirect a short code with HTTP 302 and record anonymized click analytics."""
    url_record = crud.get_url_by_short_code(db=db, short_code=short_code)
    if url_record is None or not url_record.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Short link not found or inactive.",
        )

    referrer = request.headers.get("referer")
    user_agent = request.headers.get("user-agent")
    crud.record_click(db=db, url_record=url_record, referrer=referrer, user_agent=user_agent)

    return RedirectResponse(url=url_record.original_url, status_code=status.HTTP_302_FOUND)
