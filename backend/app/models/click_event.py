from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String, Text, text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class ClickEvent(Base):
    __tablename__ = "click_events"

    id = Column(Integer, primary_key=True)
    url_id = Column(
        Integer,
        ForeignKey("urls.id", name="fk_click_events_url_id", ondelete="CASCADE"),
        nullable=False,
    )
    clicked_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

    browser = Column(
        String(100),
        nullable=False,
        default="Unknown",
        server_default=text("'Unknown'"),
    )
    operating_system = Column(
        String(100),
        nullable=False,
        default="Unknown",
        server_default=text("'Unknown'"),
    )
    device = Column(
        String(100),
        nullable=False,
        default="Unknown",
        server_default=text("'Unknown'"),
    )
    country = Column(
        String(100),
        nullable=False,
        default="Unknown",
        server_default=text("'Unknown'"),
    )
    city = Column(
        String(100),
        nullable=False,
        default="Unknown",
        server_default=text("'Unknown'"),
    )
    referrer = Column(Text, nullable=True)

    __table_args__ = (
        Index("ix_click_events_url_id_clicked_at", "url_id", clicked_at.desc()),
    )

    url = relationship("URL", back_populates="click_events")
