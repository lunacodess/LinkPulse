from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base, btrim


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", name="fk_campaigns_user_id", ondelete="CASCADE"),
        nullable=False,
    )
    name = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        UniqueConstraint("user_id", "name", name="uq_campaigns_user_id_name"),
        UniqueConstraint("id", "user_id", name="uq_campaigns_id_user_id"),
        CheckConstraint(btrim(name) != "", name="name_not_blank"),
    )

    owner = relationship("User", back_populates="campaigns")
    urls = relationship(
        "URL",
        back_populates="campaign",
        foreign_keys="[URL.campaign_id, URL.user_id]",
        overlaps="owner,urls",
        passive_deletes="all",
    )
