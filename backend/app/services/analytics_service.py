import ipaddress
from collections import Counter
from typing import Optional

import httpx
from sqlalchemy.orm import Session
from user_agents import parse

from app.models.click_event import ClickEvent
from app.models.url import URL

MAX_METADATA_LENGTH = 100


def _normalize_metadata_value(value: Optional[str]) -> str:
    cleaned = (value or "").strip()
    if not cleaned:
        return "Unknown"
    return cleaned[:MAX_METADATA_LENGTH]


def extract_click_metadata(request) -> dict[str, Optional[str]]:
    """Parse User-Agent, referrer, and optional geo-IP data outside DB locks.

    Perform external HTTP geo-IP lookup before opening any PostgreSQL
    transaction calling resolve_and_record_click() so no FOR UPDATE row lock
    is held during network I/O.
    """
    user_agent_string = request.headers.get("user-agent", "")
    user_agent = parse(user_agent_string)

    browser = _normalize_metadata_value(user_agent.browser.family)
    operating_system = _normalize_metadata_value(user_agent.os.family)
    device = _normalize_metadata_value(user_agent.device.family)

    country = "Unknown"
    city = "Unknown"

    client_ip = request.client.host if request.client else None

    if client_ip:
        try:
            ip = ipaddress.ip_address(client_ip)

            if ip.is_global:
                response = httpx.get(
                    f"https://ipapi.co/{client_ip}/json/",
                    timeout=1.5,
                )

                if response.status_code == 200:
                    location_data = response.json()

                    if not location_data.get("error"):
                        country = _normalize_metadata_value(
                            location_data.get("country_name")
                        )
                        city = _normalize_metadata_value(
                            location_data.get("city")
                        )

        except (ValueError, httpx.HTTPError):
            pass

    referrer = (request.headers.get("referer") or "").strip() or None

    return {
        "browser": browser,
        "operating_system": operating_system,
        "device": device,
        "country": country,
        "city": city,
        "referrer": referrer,
    }


def record_click(
    db: Session,
    url: URL,
    request,
    metadata: Optional[dict[str, Optional[str]]] = None,
):
    if metadata is None:
        metadata = extract_click_metadata(request)

    event = ClickEvent(
        url_id=url.id,
        browser=_normalize_metadata_value(metadata.get("browser")),
        operating_system=_normalize_metadata_value(metadata.get("operating_system")),
        device=_normalize_metadata_value(metadata.get("device")),
        country=_normalize_metadata_value(metadata.get("country")),
        city=_normalize_metadata_value(metadata.get("city")),
        referrer=(metadata.get("referrer") or None),
    )

    db.add(event)


def get_analytics(db: Session, url: URL):
    events = db.query(ClickEvent).filter(
        ClickEvent.url_id == url.id
    ).all()

    def count_values(attribute):
        counts = Counter(
            getattr(event, attribute) or "Unknown"
            for event in events
        )

        return [
            {"name": name, "clicks": count}
            for name, count in counts.most_common()
        ]

    return {
        "short_code": url.short_code,
        "total_clicks": url.click_count,
        "browsers": count_values("browser"),
        "operating_systems": count_values("operating_system"),
        "devices": count_values("device"),
        "countries": count_values("country"),
        "cities": count_values("city"),
    }
