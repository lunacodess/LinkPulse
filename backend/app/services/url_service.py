
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.url import URL
from app.models.user import User
from app.schemas.url import URLCreate
from app.services.code_generator import generate_short_code
from app.services.analytics_service import record_click


def create_url(db: Session, url_data: URLCreate, current_user: User):
    max_attempts = 5

    for attempt in range(max_attempts):
        if url_data.custom_alias:
            short_code = url_data.custom_alias

            existing_url = db.query(URL).filter(
                URL.short_code == short_code
            ).first()

            if existing_url:
                raise HTTPException(
                    status_code=409,
                    detail="This custom alias is already taken."
                )
        else:
            short_code = generate_short_code()

            existing_url = db.query(URL).filter(
                URL.short_code == short_code
            ).first()

            if existing_url:
                continue

        db_url = URL(
            original_url=str(url_data.original_url),
            short_code=short_code,
            expires_at=url_data.expires_at,
            max_clicks=url_data.max_clicks,
            user_id=current_user.id
        )

        try:
            db.add(db_url)
            db.commit()
            db.refresh(db_url)
            return db_url

        except IntegrityError:
            db.rollback()

            # A custom alias must never be silently changed.
            if url_data.custom_alias:
                existing_url = db.query(URL).filter(
                    URL.short_code == short_code
                ).first()

                if existing_url:
                    raise HTTPException(
                        status_code=409,
                        detail="This custom alias is already taken."
                    )

                raise

            # Retry only if another request created this exact code.
            existing_url = db.query(URL).filter(
                URL.short_code == short_code
            ).first()

            if not existing_url:
                raise

    raise HTTPException(
        status_code=503,
        detail="Could not generate a unique short code. Please try again."
    )


def get_user_urls(db: Session, current_user: User):
    return db.query(URL).filter(
        URL.user_id == current_user.id
    ).order_by(URL.created_at.desc()).all()


def deactivate_url(db: Session, short_code: str, current_user: User):
    url = db.query(URL).filter(
        URL.short_code == short_code,
        URL.user_id == current_user.id
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found."
        )

    url.is_active = False
    db.commit()

    return {"message": "Short URL deactivated successfully."}


def get_original_url(
    db: Session,
    short_code: str,
    request
):
    url = db.query(URL).filter(
        URL.short_code == short_code
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found."
        )

    if not url.is_active:
        raise HTTPException(
            status_code=410,
            detail="This short URL is no longer active."
        )

    if url.expires_at:
        expiry = url.expires_at

        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)

        if expiry <= datetime.now(timezone.utc):
            url.is_active = False
            db.commit()

            raise HTTPException(
                status_code=410,
                detail="This short URL has expired."
            )

    if url.max_clicks is not None:
        if url.click_count >= url.max_clicks:
            url.is_active = False
            db.commit()

            raise HTTPException(
                status_code=410,
                detail="This short URL has reached its click limit."
            )

    url.click_count += 1

    record_click(db, url, request)

    db.commit()

    return url
