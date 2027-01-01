import ipaddress
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
from sqlalchemy.orm import Session
from user_agents import parse

from app.models.campaign import Campaign
from app.models.click_event import ClickEvent
from app.models.url import URL
from app.models.user import User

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


def _count_values(events: list[ClickEvent], attribute: str, default: str = "Unknown") -> list[dict]:
    counts = Counter(
        (getattr(event, attribute) or default)
        for event in events
    )
    return [
        {"name": name, "clicks": count}
        for name, count in counts.most_common()
    ]


def _count_referrers(events: list[ClickEvent]) -> list[dict]:
    counts = Counter()
    for event in events:
        raw = (event.referrer or "").strip()
        if not raw:
            counts["Direct / Unknown"] += 1
        else:
            counts[raw] += 1
    return [
        {"name": name, "clicks": count}
        for name, count in counts.most_common()
    ]


def get_analytics(db: Session, url: URL):
    events = db.query(ClickEvent).filter(
        ClickEvent.url_id == url.id
    ).all()

    return {
        "short_code": url.short_code,
        "total_clicks": url.click_count,
        "browsers": _count_values(events, "browser"),
        "operating_systems": _count_values(events, "operating_system"),
        "devices": _count_values(events, "device"),
        "countries": _count_values(events, "country"),
        "cities": _count_values(events, "city"),
        "referrers": _count_referrers(events),
    }


def _to_utc_date(dt: Optional[datetime]):
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc).date()
    return dt.astimezone(timezone.utc).date()


def get_workspace_analytics_summary(db: Session, current_user: User, days: int = 7) -> dict:
    urls = (
        db.query(URL)
        .filter(URL.user_id == current_user.id)
        .all()
    )
    campaigns = (
        db.query(Campaign)
        .filter(Campaign.user_id == current_user.id)
        .order_by(Campaign.created_at.desc())
        .all()
    )

    url_ids = [u.id for u in urls]
    now_utc = datetime.now(timezone.utc)
    cutoff_date = (now_utc - timedelta(days=days - 1)).date()

    events: list[ClickEvent] = []
    if url_ids:
        all_events = (
            db.query(ClickEvent)
            .filter(ClickEvent.url_id.in_(url_ids))
            .all()
        )
        events = [
            ev for ev in all_events
            if _to_utc_date(ev.clicked_at) is not None and _to_utc_date(ev.clicked_at) >= cutoff_date
        ]

    # Build real daily buckets for the requested window (oldest -> newest)
    daily_counts = Counter(_to_utc_date(ev.clicked_at) for ev in events)
    activity_over_time = []
    for offset in range(days):
        bucket_date = cutoff_date + timedelta(days=offset)
        if days <= 7:
            label = bucket_date.strftime("%a")
        else:
            label = bucket_date.strftime("%m/%d")
        activity_over_time.append({
            "date": bucket_date.isoformat(),
            "label": label,
            "clicks": int(daily_counts.get(bucket_date, 0)),
        })

    top_links = sorted(urls, key=lambda u: u.click_count, reverse=True)[:5]

    campaign_stats = []
    for camp in campaigns:
        camp_urls = [u for u in urls if u.campaign_id == camp.id]
        campaign_stats.append({
            "id": camp.id,
            "name": camp.name,
            "link_count": len(camp_urls),
            "click_count": sum(u.click_count for u in camp_urls),
        })

    return {
        "days": days,
        "total_links": len(urls),
        "active_links": sum(1 for u in urls if u.is_active),
        "total_clicks": sum(u.click_count for u in urls),
        "window_clicks": len(events),
        "browsers": _count_values(events, "browser"),
        "operating_systems": _count_values(events, "operating_system"),
        "devices": _count_values(events, "device"),
        "countries": _count_values(events, "country"),
        "cities": _count_values(events, "city"),
        "referrers": _count_referrers(events),
        "activity_over_time": activity_over_time,
        "top_links": [
            {
                "id": u.id,
                "short_code": u.short_code,
                "original_url": u.original_url,
                "click_count": u.click_count,
                "is_active": u.is_active,
            }
            for u in top_links
        ],
        "campaigns": campaign_stats,
    }
