from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.dependencies import is_unique_violation
from app.models.url import URL
from app.models.user import User
from app.schemas.url import URLCreate
from app.services.analytics_service import extract_click_metadata, record_click
from app.services.code_generator import generate_short_code

_RESOLVE_AND_RECORD_CLICK_SQL = text(
    """
    SELECT status, destination_url
    FROM public.resolve_and_record_click(
        :short_code,
        :browser,
        :operating_system,
        :device,
        :country,
        :city,
        :referrer
    )
    """
)


def create_url(db: Session, url_data: URLCreate, current_user: User):
    max_attempts = 5

    for _ in range(max_attempts):
        if url_data.custom_alias:
            short_code = url_data.custom_alias
        else:
            short_code = generate_short_code()

        db_url = URL(
            original_url=str(url_data.original_url),
            short_code=short_code,
            expires_at=url_data.expires_at,
            max_clicks=url_data.max_clicks,
            user_id=current_user.id,
        )

        try:
            db.add(db_url)
            db.commit()
            db.refresh(db_url)
            return db_url

        except IntegrityError as exc:
            db.rollback()

            # Under RLS, SELECT cannot detect another user's short_code, so
            # inspect the database unique-constraint violation directly.
            if is_unique_violation(
                exc,
                constraint_name="uq_urls_short_code",
                sqlite_target="urls.short_code",
            ):
                if url_data.custom_alias:
                    raise HTTPException(
                        status_code=409,
                        detail="This custom alias is already taken.",
                    ) from exc
                continue

            raise

    raise HTTPException(
        status_code=503,
        detail="Could not generate a unique short code. Please try again.",
    )


def get_user_urls(db: Session, current_user: User):
    return db.query(URL).filter(
        URL.user_id == current_user.id
    ).order_by(URL.created_at.desc()).all()


def deactivate_url(db: Session, short_code: str, current_user: User):
    url = db.query(URL).filter(
        URL.short_code == short_code,
        URL.user_id == current_user.id,
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found.",
        )

    url.is_active = False
    db.commit()

    return {"message": "Short URL deactivated successfully."}


def _resolve_redirect_postgresql(
    db: Session,
    short_code: str,
    metadata: dict,
) -> str:
    row = db.execute(
        _RESOLVE_AND_RECORD_CLICK_SQL,
        {
            "short_code": short_code,
            "browser": metadata["browser"],
            "operating_system": metadata["operating_system"],
            "device": metadata["device"],
            "country": metadata["country"],
            "city": metadata["city"],
            "referrer": metadata["referrer"],
        },
    ).mappings().first()

    if row is None or row["status"] == "not_found":
        raise HTTPException(
            status_code=404,
            detail="Short URL not found.",
        )

    status = row["status"]

    if status == "inactive":
        raise HTTPException(
            status_code=410,
            detail="This short URL is no longer active.",
        )

    if status == "expired":
        # Persist is_active = false set inside resolve_and_record_click().
        db.commit()
        raise HTTPException(
            status_code=410,
            detail="This short URL has expired.",
        )

    if status == "limit_reached":
        # Persist is_active = false set inside resolve_and_record_click().
        db.commit()
        raise HTTPException(
            status_code=410,
            detail="This short URL has reached its click limit.",
        )

    if status == "ok" and row["destination_url"]:
        db.commit()
        return row["destination_url"]

    raise HTTPException(
        status_code=500,
        detail="Could not resolve short URL.",
    )


def _resolve_redirect_sqlite(
    db: Session,
    short_code: str,
    request,
    metadata: dict,
) -> str:
    if not short_code or not short_code.strip():
        raise HTTPException(
            status_code=404,
            detail="Short URL not found.",
        )

    url = db.query(URL).filter(
        URL.short_code == short_code
    ).first()

    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found.",
        )

    if not url.is_active:
        raise HTTPException(
            status_code=410,
            detail="This short URL is no longer active.",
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
                detail="This short URL has expired.",
            )

    if url.max_clicks is not None and url.click_count >= url.max_clicks:
        url.is_active = False
        db.commit()

        raise HTTPException(
            status_code=410,
            detail="This short URL has reached its click limit.",
        )

    destination_url = url.original_url
    url.click_count += 1

    record_click(db, url, request, metadata=metadata)
    db.commit()

    return destination_url


def get_original_url(
    db: Session,
    short_code: str,
    request,
) -> str:
    """Resolve a public short code and record its click analytics.

    Returns only the destination URL string so private URL columns are never
    exposed during public redirects. On PostgreSQL, delegates atomically to
    public.resolve_and_record_click() (Option 2B).
    """
    # Resolve User-Agent, referrer, and optional geo-IP BEFORE opening any DB
    # transaction or holding the PostgreSQL FOR UPDATE row lock.
    metadata = extract_click_metadata(request)

    if db.get_bind().dialect.name == "postgresql":
        return _resolve_redirect_postgresql(db, short_code, metadata)

    return _resolve_redirect_sqlite(db, short_code, request, metadata)
