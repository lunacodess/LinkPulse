
import ipaddress
from collections import Counter

import httpx
from user_agents import parse
from sqlalchemy.orm import Session

from app.models.url import URL
from app.models.click_event import ClickEvent


def record_click(db: Session, url: URL, request):
    user_agent_string = request.headers.get("user-agent", "")
    user_agent = parse(user_agent_string)

    browser = user_agent.browser.family or "Unknown"
    operating_system = user_agent.os.family or "Unknown"
    device = user_agent.device.family or "Unknown"

    country = "Unknown"
    city = "Unknown"

    client_ip = request.client.host if request.client else None

    if client_ip:
        try:
            ip = ipaddress.ip_address(client_ip)

            if ip.is_global:
                response = httpx.get(
                    f"https://ipapi.co/{client_ip}/json/",
                    timeout=1.5
                )

                if response.status_code == 200:
                    location_data = response.json()

                    if not location_data.get("error"):
                        country = location_data.get(
                            "country_name", "Unknown"
                        ) or "Unknown"

                        city = location_data.get(
                            "city", "Unknown"
                        ) or "Unknown"

        except (ValueError, httpx.HTTPError):
            pass

    event = ClickEvent(
        url_id=url.id,
        browser=browser,
        operating_system=operating_system,
        device=device,
        country=country,
        city=city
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
        "cities": count_values("city")
    }
