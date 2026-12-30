
import os

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse, Response
from sqlalchemy.orm import Session

from app.database.dependencies import get_db, get_current_user
from app.schemas.url import URLCreate, URLResponse
from app.services.url_service import (
    create_url,
    get_original_url,
    get_user_urls,
    deactivate_url
)
from app.services.analytics_service import get_analytics
from app.services.qr_service import generate_qr_code
from app.models.url import URL
from app.models.user import User

router = APIRouter(prefix="/urls", tags=["URLs"])


@router.post("/", response_model=URLResponse)
def create_short_url(
    url_data: URLCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_url(db, url_data, current_user)


@router.get("/", response_model=list[URLResponse])
def list_user_urls(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_user_urls(db, current_user)


@router.delete("/{short_code}")
def delete_short_url(
    short_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return deactivate_url(db, short_code, current_user)


@router.get("/{short_code}/stats")
def get_url_stats(
    short_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    url = db.query(URL).filter(
        URL.short_code == short_code,
        URL.user_id == current_user.id
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found."
        )

    return {
        "short_code": url.short_code,
        "click_count": url.click_count
    }


@router.get("/{short_code}/analytics")
def get_url_analytics(
    short_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    url = db.query(URL).filter(
        URL.short_code == short_code,
        URL.user_id == current_user.id
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found."
        )

    return get_analytics(db, url)


@router.get("/{short_code}/qr")
def get_url_qr_code(
    short_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    url = db.query(URL).filter(
        URL.short_code == short_code,
        URL.user_id == current_user.id
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found."
        )

    backend_url = os.getenv(
        "BACKEND_URL",
        "http://127.0.0.1:8000"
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
        }
    )


@router.get("/{short_code}")
def redirect_to_original(
    short_code: str,
    request: Request,
    db: Session = Depends(get_db)
):
    destination_url = get_original_url(db, short_code, request)

    return RedirectResponse(
        url=destination_url,
        status_code=302
    )
