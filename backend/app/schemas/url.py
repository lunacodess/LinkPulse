
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, HttpUrl, Field, field_validator, ConfigDict


class URLCreate(BaseModel):
    original_url: HttpUrl

    custom_alias: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=20,
        pattern=r"^[a-zA-Z0-9_-]+$"
    )

    expires_at: Optional[datetime] = None
    max_clicks: Optional[int] = Field(default=None, gt=0)

    @field_validator("original_url")
    @classmethod
    def validate_url_scheme(cls, value):
        if value.scheme not in ("http", "https"):
            raise ValueError("Only HTTP and HTTPS URLs are allowed.")
        return value


class URLResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    original_url: str
    short_code: str
    created_at: datetime
    expires_at: Optional[datetime] = None
    max_clicks: Optional[int] = None
    click_count: int
    is_active: bool
