import ipaddress
from datetime import datetime
from typing import Optional
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    field_validator,
)

from app.core.config import BACKEND_HOST


def validate_destination_url(value: HttpUrl) -> HttpUrl:
    if value.scheme not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS URLs are allowed.")

    parsed = urlsplit(str(value))
    hostname = (parsed.hostname or "").lower().rstrip(".")

    if not hostname:
        raise ValueError("URL must contain a hostname.")

    if parsed.username or parsed.password:
        raise ValueError("URLs containing credentials are not allowed.")

    if hostname == BACKEND_HOST:
        raise ValueError("Redirecting to the LinkPulse backend is not allowed.")

    if (
        hostname == "localhost"
        or hostname.endswith(".localhost")
        or hostname.endswith((".local", ".internal", ".lan"))
    ):
        raise ValueError("Local and internal destinations are not allowed.")

    try:
        ip = ipaddress.ip_address(hostname)
        if not ip.is_global:
            raise ValueError("Private and non-public IP addresses are not allowed.")
    except ValueError as error:
        if "not allowed" in str(error):
            raise
        # Ordinary domain names are allowed.

    return value


class URLCreate(BaseModel):
    original_url: HttpUrl

    custom_alias: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=20,
        pattern=r"^[a-zA-Z0-9_-]+$",
    )

    expires_at: Optional[datetime] = None
    max_clicks: Optional[int] = Field(default=None, gt=0)
    campaign_id: Optional[int] = Field(default=None, gt=0)

    @field_validator("original_url")
    @classmethod
    def validate_url_destination(cls, value: HttpUrl) -> HttpUrl:
        return validate_destination_url(value)


class URLUpdate(BaseModel):
    original_url: Optional[HttpUrl] = None
    expires_at: Optional[datetime] = None
    max_clicks: Optional[int] = Field(default=None, gt=0)
    campaign_id: Optional[int] = Field(default=None, gt=0)
    is_active: Optional[bool] = None

    @field_validator("original_url")
    @classmethod
    def validate_url_destination(cls, value: Optional[HttpUrl]) -> Optional[HttpUrl]:
        if value is None:
            return None
        return validate_destination_url(value)


class URLResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    original_url: str
    short_code: str
    campaign_id: Optional[int] = None
    campaign_name: Optional[str] = None
    created_at: datetime
    expires_at: Optional[datetime] = None
    max_clicks: Optional[int] = None
    click_count: int
    is_active: bool


class BulkURLItem(BaseModel):
    row_number: Optional[int] = None
    original_url: str
    custom_alias: Optional[str] = None
    campaign_id: Optional[int] = Field(default=None, gt=0)


class BulkImportRequest(BaseModel):
    items: list[BulkURLItem] = Field(min_length=1, max_length=200)


class BulkImportRowResult(BaseModel):
    row_number: Optional[int] = None
    original_url: str
    short_code: Optional[str] = None
    campaign_id: Optional[int] = None
    status: str
    detail: str
    url: Optional[URLResponse] = None


class BulkImportResponse(BaseModel):
    created_count: int
    duplicate_count: int
    invalid_count: int
    error_count: int
    results: list[BulkImportRowResult]
