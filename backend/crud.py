import secrets
import string
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models import ClickAnalytics, URL

ALPHABET = string.ascii_letters + string.digits
SORT_COLUMNS = {
    "created_at": URL.created_at,
    "clicks": URL.click_count,
}


class DuplicateAliasError(Exception):
    """Raised when a requested custom alias already exists."""


def generate_short_code(db: Session, length: int = 7) -> str:
    """Generate a cryptographically random, unique 6-8 character alphanumeric short code."""
    for attempt in range(20):
        code_length = length if attempt < 10 else 8
        candidate = "".join(secrets.choice(ALPHABET) for _ in range(code_length))
        exists = db.execute(select(URL.id).where(URL.short_code == candidate)).scalar_one_or_none()
        if exists is None:
            return candidate
    raise RuntimeError("Unable to generate a unique short code.")


def get_url_by_id(db: Session, url_id: int) -> Optional[URL]:
    """Fetch a single URL record by primary key."""
    return db.execute(select(URL).where(URL.id == url_id)).scalar_one_or_none()


def get_url_by_short_code(db: Session, short_code: str) -> Optional[URL]:
    """Fetch a single URL record by exact short code."""
    return db.execute(select(URL).where(URL.short_code == short_code)).scalar_one_or_none()


def create_short_url(
    db: Session,
    original_url: str,
    custom_alias: Optional[str] = None,
) -> URL:
    """Create and persist a new shortened URL."""
    if custom_alias:
        existing = db.execute(
            select(URL.id).where(func.lower(URL.short_code) == custom_alias.lower())
        ).scalar_one_or_none()
        if existing is not None:
            raise DuplicateAliasError(f"The alias '{custom_alias}' is already in use.")
        short_code = custom_alias
    else:
        short_code = generate_short_code(db, length=7)

    url_record = URL(
        original_url=original_url,
        short_code=short_code,
        is_active=True,
        click_count=0,
    )
    db.add(url_record)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if custom_alias:
            raise DuplicateAliasError(f"The alias '{custom_alias}' is already in use.") from exc
        raise RuntimeError("Database conflict while creating short URL.") from exc

    db.refresh(url_record)
    return url_record


def list_urls(
    db: Session,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
) -> list[URL]:
    """List URLs with parameterized search filtering and allowlisted sorting."""
    stmt = select(URL)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                URL.original_url.ilike(pattern),
                URL.short_code.ilike(pattern),
            )
        )

    sort_col = SORT_COLUMNS.get(sort_by, URL.created_at)
    order_fn = asc if order == "asc" else desc
    stmt = stmt.order_by(order_fn(sort_col), desc(URL.id))

    return list(db.execute(stmt).scalars().all())


def delete_url(db: Session, url_id: int) -> bool:
    """Delete a URL and cascade-delete its click analytics."""
    url_record = get_url_by_id(db, url_id)
    if url_record is None:
        return False
    db.delete(url_record)
    db.commit()
    return True


def record_click(
    db: Session,
    url_record: URL,
    referrer: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> ClickAnalytics:
    """Atomically increment click_count and insert an anonymized ClickAnalytics row."""
    clean_referrer = referrer.strip()[:2048] if referrer and referrer.strip() else None
    clean_ua = user_agent.strip()[:512] if user_agent and user_agent.strip() else None

    url_record.click_count = URL.click_count + 1
    event = ClickAnalytics(
        url_id=url_record.id,
        referrer=clean_referrer,
        user_agent=clean_ua,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def get_daily_clicks(
    db: Session,
    days: int = 14,
    url_id: Optional[int] = None,
) -> list[dict]:
    """Return click counts grouped by UTC date for the last N days (zero-filled)."""
    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=days - 1)
    start_dt = datetime(start_date.year, start_date.month, start_date.day, tzinfo=timezone.utc)

    date_expr = func.date(ClickAnalytics.clicked_at)
    stmt = (
        select(date_expr.label("day"), func.count(ClickAnalytics.id).label("clicks"))
        .where(ClickAnalytics.clicked_at >= start_dt)
    )
    if url_id is not None:
        stmt = stmt.where(ClickAnalytics.url_id == url_id)

    stmt = stmt.group_by(date_expr).order_by(date_expr)
    rows = db.execute(stmt).all()
    counts_by_day = {str(row.day): int(row.clicks) for row in rows}

    series = []
    for offset in range(days):
        day = start_date + timedelta(days=offset)
        day_str = day.isoformat()
        series.append({"date": day_str, "clicks": counts_by_day.get(day_str, 0)})
    return series


def get_overview_analytics(db: Session) -> dict:
    """Compute live dashboard overview metrics from the SQLite database."""
    total_links = db.execute(select(func.count(URL.id))).scalar() or 0
    total_clicks = db.execute(select(func.coalesce(func.sum(URL.click_count), 0))).scalar() or 0
    active_links = (
        db.execute(select(func.count(URL.id)).where(URL.is_active.is_(True))).scalar() or 0
    )
    average_clicks = round(total_clicks / total_links, 2) if total_links > 0 else 0.0

    most_popular_url = db.execute(
        select(URL).order_by(desc(URL.click_count), desc(URL.created_at)).limit(1)
    ).scalar_one_or_none()

    recent_urls = list(
        db.execute(select(URL).order_by(desc(URL.created_at), desc(URL.id)).limit(5)).scalars().all()
    )
    popular_urls = list(
        db.execute(select(URL).order_by(desc(URL.click_count), desc(URL.id)).limit(5)).scalars().all()
    )
    daily_clicks = get_daily_clicks(db, days=14)

    return {
        "total_links": int(total_links),
        "total_clicks": int(total_clicks),
        "active_links": int(active_links),
        "average_clicks": float(average_clicks),
        "most_popular_url": most_popular_url,
        "recent_urls": recent_urls,
        "popular_urls": popular_urls,
        "daily_clicks": daily_clicks,
    }


def get_recent_clicks(db: Session, url_id: int, limit: int = 20) -> list[ClickAnalytics]:
    """Return the most recent click events for a given URL."""
    stmt = (
        select(ClickAnalytics)
        .where(ClickAnalytics.url_id == url_id)
        .order_by(desc(ClickAnalytics.clicked_at), desc(ClickAnalytics.id))
        .limit(limit)
    )
    return list(db.execute(stmt).scalars().all())


def get_all_clicks(db: Session, url_id: int) -> list[ClickAnalytics]:
    """Return full click history for a given URL ordered newest first."""
    stmt = (
        select(ClickAnalytics)
        .where(ClickAnalytics.url_id == url_id)
        .order_by(desc(ClickAnalytics.clicked_at), desc(ClickAnalytics.id))
    )
    return list(db.execute(stmt).scalars().all())
