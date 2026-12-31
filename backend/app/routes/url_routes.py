import os
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import RedirectResponse, Response
from sqlalchemy.orm import Session, joinedload

from app.database.dependencies import get_current_user, get_db
from app.models.url import URL
from app.models.user import User
from app.schemas.url import (
    BulkImportRequest,
    BulkImportResponse,
    URLCreate,
    URLResponse,
    URLUpdate,
)
from app.services.analytics_service import get_analytics, get_workspace_analytics_summary
from app.services.qr_service import generate_qr_code
from app.services.url_service import (
    bulk_create_urls,
    create_url,
    deactivate_url,
    get_original_url,
    get_user_urls,
    serialize_url,
    update_url,
)

router = APIRouter(prefix="/urls", tags=["URLs"])


@router.post("/", response_model=URLResponse)
def create_short_url(
    url_data: URLCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    created = create_url(db, url_data, current_user)
    loaded = (
        db.query(URL)
        .options(joinedload(URL.campaign))
        .filter(URL.id == created.id, URL.user_id == current_user.id)
        .one()
    )
    return serialize_url(loaded)


@router.get("/", response_model=list[URLResponse])
def list_user_urls(
    campaign_id: Optional[int] = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    urls = get_user_urls(db, current_user, campaign_id=campaign_id)
    return [serialize_url(u) for u in urls]


# Static subpaths MUST be registered before /{short_code}
@router.get("/analytics/summary")
def get_user_analytics_summary(
    days: int = Query(default=7, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_workspace_analytics_summary(db, current_user, days=days)


@router.post("/bulk", response_model=BulkImportResponse)
def bulk_import_urls(
    payload: BulkImportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return bulk_create_urls(db, payload, current_user)


@router.patch("/{short_code}", response_model=URLResponse)
def update_short_url(
    short_code: str,
    url_data: URLUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    updated = update_url(db, short_code, url_data, current_user)
    return serialize_url(updated)


@router.delete("/{short_code}")
def delete_short_url(
    short_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return deactivate_url(db, short_code, current_user)


@router.get("/{short_code}/stats")
def get_url_stats(
    short_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    url = db.query(URL).filter(
        URL.short_code == short_code,
        URL.user_id == current_user.id,
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found.",
        )

    return {
        "short_code": url.short_code,
        "click_count": url.click_count,
    }


@router.get("/{short_code}/analytics")
def get_url_analytics(
    short_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    url = db.query(URL).filter(
        URL.short_code == short_code,
        URL.user_id == current_user.id,
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found.",
        )

    return get_analytics(db, url)


@router.get("/{short_code}/qr")
def get_url_qr_code(
    short_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    url = db.query(URL).filter(
        URL.short_code == short_code,
        URL.user_id == current_user.id,
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found.",
        )

    backend_url = os.getenv(
        "BACKEND_URL",
        "http://127.0.0.1:8000",
    ).rstrip("/")

    short_url = f"{backend_url}/urls/{url.short_code}"

    qr_image = generate_qr_code(short_url)

    return Response(
        content=qr_image,
        media_type="image/png",
        headers={
            "Content-Disposition": (
                f'inline; filename="{url.short_code}.png"'
            )
        },
    )


@router.get("/{short_code}")
def redirect_to_original(
    short_code: str,
    request: Request,
    db: Session = Depends(get_db),
):
    destination_url = get_original_url(db, short_code, request)

    return RedirectResponse(
        url=destination_url,
        status_code=302,
    )
