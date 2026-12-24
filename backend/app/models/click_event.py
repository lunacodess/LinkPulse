
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func

from app.database.connection import Base


class ClickEvent(Base):
    __tablename__ = "click_events"

    id = Column(Integer, primary_key=True, index=True)

    url_id = Column(
        Integer,
        ForeignKey("urls.id"),
        nullable=False,
        index=True
    )

    clicked_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    browser = Column(String(100), default="Unknown")
    operating_system = Column(String(100), default="Unknown")
    device = Column(String(100), default="Unknown")
    country = Column(String(100), default="Unknown")
    city = Column(String(100), default="Unknown")
