from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from database import Base


def utc_now() -> datetime:
    """Return the current UTC timestamp."""
    return datetime.now(timezone.utc)


class URL(Base):
    """Stores shortened URLs and aggregate click counts."""

    __tablename__ = "urls"

    id = Column(Integer, primary_key=True, index=True)
    original_url = Column(String(2048), nullable=False)
    short_code = Column(String(40), unique=True, index=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    click_count = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    clicks = relationship(
        "ClickAnalytics",
        back_populates="url",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class ClickAnalytics(Base):
    """Stores anonymized click events for a shortened URL. No IP addresses are stored."""

    __tablename__ = "click_analytics"

    id = Column(Integer, primary_key=True, index=True)
    url_id = Column(
        Integer,
        ForeignKey("urls.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    clicked_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)
    referrer = Column(String(2048), nullable=True)
    user_agent = Column(String(512), nullable=True)

    url = relationship("URL", back_populates="clicks")
