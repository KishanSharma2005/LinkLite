import re
from datetime import datetime
from typing import Optional
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_URL_LENGTH = 2048
ALIAS_REGEX = re.compile(r"^[A-Za-z0-9-]+$")
HOST_LABEL_REGEX = re.compile(r"^[A-Za-z0-9-]+$")

RESERVED_ALIASES = frozenset(
    {
        "api",
        "docs",
        "redoc",
        "openapi",
        "dashboard",
        "settings",
        "analytics",
        "my-links",
    }
)


class ShortenRequest(BaseModel):
    """Request body for shortening a URL."""

    original_url: str = Field(..., description="The destination http:// or https:// URL.")
    custom_alias: Optional[str] = Field(
        default=None,
        description="Optional custom short alias (3-40 chars, letters, numbers, hyphens).",
    )

    @field_validator("original_url", mode="before")
    @classmethod
    def validate_original_url(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("URL must be a string.")
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("URL cannot be empty.")
        if len(cleaned) > MAX_URL_LENGTH:
            raise ValueError(f"URL cannot exceed {MAX_URL_LENGTH} characters.")
        if any(ch.isspace() or ord(ch) < 32 for ch in cleaned):
            raise ValueError("URL cannot contain spaces or control characters.")

        parsed = urlparse(cleaned)
        if parsed.scheme.lower() not in ("http", "https"):
            raise ValueError("URL must start with http:// or https://.")
        if not parsed.netloc or not parsed.hostname:
            raise ValueError("URL must include a valid domain or host.")

        hostname = parsed.hostname
        if hostname.startswith(".") or hostname.endswith(".") or ".." in hostname:
            raise ValueError("URL contains an invalid hostname.")

        # Validate each label in a domain name (also allows localhost and IPv4/IPv6).
        if ":" not in hostname:
            labels = hostname.split(".")
            for label in labels:
                if not label or not HOST_LABEL_REGEX.match(label) or label.startswith("-") or label.endswith("-"):
                    raise ValueError("URL contains an invalid domain name.")
            if len(labels) == 1 and hostname.lower() != "localhost":
                raise ValueError("URL must include a valid domain name (e.g., https://example.com).")

        return cleaned

    @field_validator("custom_alias", mode="before")
    @classmethod
    def validate_custom_alias(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Custom alias must be a string.")
        cleaned = value.strip()
        if not cleaned:
            return None
        if len(cleaned) < 3 or len(cleaned) > 40:
            raise ValueError("Custom alias must be between 3 and 40 characters long.")
        if not ALIAS_REGEX.match(cleaned):
            raise ValueError("Custom alias can only contain letters, numbers, and hyphens.")
        if cleaned.startswith("-") or cleaned.endswith("-"):
            raise ValueError("Custom alias cannot start or end with a hyphen.")
        if cleaned.lower() in RESERVED_ALIASES:
            raise ValueError(f"'{cleaned}' is a reserved word and cannot be used as an alias.")
        return cleaned


class URLResponse(BaseModel):
    """Serialized shortened URL record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    original_url: str
    short_code: str
    short_url: str
    created_at: datetime
    click_count: int
    is_active: bool


class URLListResponse(BaseModel):
    """Response payload for listing shortened URLs."""

    items: list[URLResponse]
    total: int


class ClickAnalyticsItem(BaseModel):
    """Single click event record (without IP address)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    url_id: int
    clicked_at: datetime
    referrer: Optional[str] = None
    user_agent: Optional[str] = None


class DailyClickPoint(BaseModel):
    """Aggregated click count for a single UTC calendar day."""

    date: str
    clicks: int


class OverviewResponse(BaseModel):
    """Dashboard overview metrics derived from live database records."""

    total_links: int
    total_clicks: int
    active_links: int
    average_clicks: float
    most_popular_url: Optional[URLResponse] = None
    recent_urls: list[URLResponse]
    popular_urls: list[URLResponse]
    daily_clicks: list[DailyClickPoint]


class URLAnalyticsResponse(BaseModel):
    """Analytics breakdown for a specific shortened URL."""

    url: URLResponse
    daily_clicks: list[DailyClickPoint]
    recent_clicks: list[ClickAnalyticsItem]


class ClickHistoryResponse(BaseModel):
    """Full click history for a specific shortened URL."""

    url: URLResponse
    total_clicks: int
    clicks: list[ClickAnalyticsItem]


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    service: str
    database: str


class DeleteResponse(BaseModel):
    """Response returned after deleting a URL."""

    message: str
    id: int
