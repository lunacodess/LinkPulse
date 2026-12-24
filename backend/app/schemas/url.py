
import ipaddress
from datetime import datetime
from typing import Optional
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    HttpUrl,
    Field,
    field_validator,
    ConfigDict
)

from app.core.config import BACKEND_HOST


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
    def validate_url_destination(cls, value):
        if value.scheme not in ("http", "https"):
            raise ValueError(
                "Only HTTP and HTTPS URLs are allowed."
            )

        parsed = urlsplit(str(value))
        hostname = (parsed.hostname or "").lower().rstrip(".")

        if not hostname:
            raise ValueError("URL must contain a hostname.")

        if parsed.username or parsed.password:
            raise ValueError(
                "URLs containing credentials are not allowed."
            )

        if hostname == BACKEND_HOST:
            raise ValueError(
                "Redirecting to the LinkPulse backend is not allowed."
            )

        if (
            hostname == "localhost"
            or hostname.endswith(".localhost")
            or hostname.endswith((".local", ".internal", ".lan"))
        ):
            raise ValueError(
                "Local and internal destinations are not allowed."
            )

        try:
            ip = ipaddress.ip_address(hostname)

            if not ip.is_global:
                raise ValueError(
                    "Private and non-public IP addresses are not allowed."
                )

        except ValueError as error:
            if "not allowed" in str(error):
                raise

            # Ordinary domain names are allowed.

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
