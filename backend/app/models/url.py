from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
    true,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class URL(Base):
    __tablename__ = "urls"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", name="fk_urls_user_id", ondelete="CASCADE"),
        nullable=False,
    )
    campaign_id = Column(Integer, nullable=True)
    original_url = Column(Text, nullable=False)
    short_code = Column(String(20), nullable=False)

    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=True)
    max_clicks = Column(Integer, nullable=True)
    click_count = Column(Integer, nullable=False, default=0, server_default=text("0"))
    is_active = Column(Boolean, nullable=False, default=True, server_default=true())

    __table_args__ = (
        UniqueConstraint("short_code", name="uq_urls_short_code"),
        ForeignKeyConstraint(
            ["campaign_id", "user_id"],
            ["campaigns.id", "campaigns.user_id"],
            name="fk_urls_campaign_id_user_id",
            ondelete="SET NULL (campaign_id)",
        ),
        CheckConstraint(
            "max_clicks IS NULL OR max_clicks > 0",
            name="max_clicks_positive",
        ),
        CheckConstraint(
            "click_count >= 0",
            name="click_count_non_negative",
        ),
        Index("ix_urls_user_id_created_at", "user_id", created_at.desc()),
        Index("ix_urls_campaign_id_user_id", "campaign_id", "user_id"),
    )

    owner = relationship(
        "User",
        back_populates="urls",
        foreign_keys=[user_id],
        overlaps="campaign,urls",
    )
    campaign = relationship(
        "Campaign",
        back_populates="urls",
        foreign_keys=[campaign_id, user_id],
        overlaps="owner,urls",
    )
    click_events = relationship(
        "ClickEvent",
        back_populates="url",
        passive_deletes=True,
    )
