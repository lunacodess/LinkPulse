from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.database.dependencies import is_unique_violation
from app.models.campaign import Campaign
from app.models.url import URL
from app.models.user import User
from app.schemas.url import BulkImportRequest, URLCreate, URLUpdate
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


def serialize_url(url: URL) -> dict:
    return {
        "id": url.id,
        "original_url": url.original_url,
        "short_code": url.short_code,
        "campaign_id": url.campaign_id,
        "campaign_name": url.campaign.name if url.campaign else None,
        "created_at": url.created_at,
        "expires_at": url.expires_at,
        "max_clicks": url.max_clicks,
        "click_count": url.click_count,
        "is_active": url.is_active,
    }


def _verify_owned_campaign(db: Session, campaign_id: Optional[int], current_user: User) -> Optional[Campaign]:
    if campaign_id is None:
        return None
    campaign = (
        db.query(Campaign)
        .filter(Campaign.id == campaign_id, Campaign.user_id == current_user.id)
        .first()
    )
    if not campaign:
        raise HTTPException(
            status_code=404,
            detail="Campaign not found.",
        )
    return campaign


def create_url(db: Session, url_data: URLCreate, current_user: User):
    _verify_owned_campaign(db, url_data.campaign_id, current_user)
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
            campaign_id=url_data.campaign_id,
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


def get_user_urls(
    db: Session,
    current_user: User,
    campaign_id: Optional[int] = None,
):
    query = (
        db.query(URL)
        .options(joinedload(URL.campaign))
        .filter(URL.user_id == current_user.id)
    )
    if campaign_id is not None:
        query = query.filter(URL.campaign_id == campaign_id)
    return query.order_by(URL.created_at.desc()).all()


def update_url(
    db: Session,
    short_code: str,
    url_data: URLUpdate,
    current_user: User,
) -> URL:
    url = (
        db.query(URL)
        .options(joinedload(URL.campaign))
        .filter(URL.short_code == short_code, URL.user_id == current_user.id)
        .first()
    )
    if not url:
        raise HTTPException(
            status_code=404,
            detail="Short URL not found.",
        )

    fields = url_data.model_fields_set

    if "original_url" in fields:
        if url_data.original_url is None:
            raise HTTPException(status_code=422, detail="Destination URL cannot be null.")
        url.original_url = str(url_data.original_url)

    if "campaign_id" in fields:
        _verify_owned_campaign(db, url_data.campaign_id, current_user)
        url.campaign_id = url_data.campaign_id

    if "expires_at" in fields:
        url.expires_at = url_data.expires_at

    if "max_clicks" in fields:
        url.max_clicks = url_data.max_clicks

    if "is_active" in fields:
        if url_data.is_active is None:
            raise HTTPException(status_code=422, detail="is_active cannot be null.")
        url.is_active = url_data.is_active

    db.commit()
    db.refresh(url)
    # Reload campaign relationship if campaign_id changed
    return (
        db.query(URL)
        .options(joinedload(URL.campaign))
        .filter(URL.id == url.id, URL.user_id == current_user.id)
        .one()
    )


def bulk_create_urls(
    db: Session,
    payload: BulkImportRequest,
    current_user: User,
) -> dict:
    results = []
    created_count = 0
    duplicate_count = 0
    invalid_count = 0
    error_count = 0

    for item in payload.items:
        alias = item.custom_alias.strip() if item.custom_alias else None
        alias = alias or None

        try:
            validated = URLCreate(
                original_url=item.original_url.strip(),
                custom_alias=alias,
                campaign_id=item.campaign_id,
            )
        except ValidationError as exc:
            first_error = exc.errors()[0].get("msg", "Invalid URL or alias.")
            invalid_count += 1
            results.append({
                "row_number": item.row_number,
                "original_url": item.original_url,
                "short_code": alias,
                "campaign_id": item.campaign_id,
                "status": "invalid",
                "detail": first_error,
                "url": None,
            })
            continue

        try:
            created = create_url(db, validated, current_user)
            created = (
                db.query(URL)
                .options(joinedload(URL.campaign))
                .filter(URL.id == created.id, URL.user_id == current_user.id)
                .one()
            )
            created_count += 1
            results.append({
                "row_number": item.row_number,
                "original_url": created.original_url,
                "short_code": created.short_code,
                "campaign_id": created.campaign_id,
                "status": "created",
                "detail": "Imported successfully.",
                "url": serialize_url(created),
            })
        except HTTPException as exc:
            if exc.status_code == 409:
                duplicate_count += 1
                row_status = "duplicate"
            elif exc.status_code in (404, 422):
                invalid_count += 1
                row_status = "invalid"
            else:
                error_count += 1
                row_status = "error"
            results.append({
                "row_number": item.row_number,
                "original_url": str(validated.original_url),
                "short_code": validated.custom_alias,
                "campaign_id": validated.campaign_id,
                "status": row_status,
                "detail": str(exc.detail),
                "url": None,
            })

    return {
        "created_count": created_count,
        "duplicate_count": duplicate_count,
        "invalid_count": invalid_count,
        "error_count": error_count,
        "results": results,
    }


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
