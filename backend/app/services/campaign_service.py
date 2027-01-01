from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.dependencies import is_unique_violation
from app.models.campaign import Campaign
from app.models.url import URL
from app.models.user import User
from app.schemas.campaign import CampaignCreate, CampaignUpdate


def _campaign_stats_map(db: Session, user_id: int) -> dict[int, tuple[int, int]]:
    rows = (
        db.query(
            URL.campaign_id,
            func.count(URL.id),
            func.coalesce(func.sum(URL.click_count), 0),
        )
        .filter(URL.user_id == user_id, URL.campaign_id.is_not(None))
        .group_by(URL.campaign_id)
        .all()
    )
    return {cid: (int(link_count), int(click_total)) for cid, link_count, click_total in rows}


def _to_response_dict(campaign: Campaign, link_count: int = 0, click_count: int = 0) -> dict:
    return {
        "id": campaign.id,
        "name": campaign.name,
        "description": campaign.description,
        "created_at": campaign.created_at,
        "updated_at": campaign.updated_at,
        "link_count": link_count,
        "click_count": click_count,
    }


def list_campaigns(db: Session, current_user: User) -> list[dict]:
    campaigns = (
        db.query(Campaign)
        .filter(Campaign.user_id == current_user.id)
        .order_by(Campaign.created_at.desc())
        .all()
    )
    stats_map = _campaign_stats_map(db, current_user.id)
    return [
        _to_response_dict(camp, *stats_map.get(camp.id, (0, 0)))
        for camp in campaigns
    ]


def get_owned_campaign(db: Session, campaign_id: int, current_user: User) -> Campaign:
    campaign = (
        db.query(Campaign)
        .filter(Campaign.id == campaign_id, Campaign.user_id == current_user.id)
        .first()
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    return campaign


def create_campaign(db: Session, data: CampaignCreate, current_user: User) -> dict:
    campaign = Campaign(
        user_id=current_user.id,
        name=data.name,
        description=data.description,
    )
    try:
        db.add(campaign)
        db.commit()
        db.refresh(campaign)
    except IntegrityError as exc:
        db.rollback()
        if is_unique_violation(
            exc,
            constraint_name="uq_campaigns_user_id_name",
            sqlite_target="campaigns.user_id, campaigns.name",
        ):
            raise HTTPException(
                status_code=409,
                detail="A campaign with this name already exists.",
            ) from exc
        raise

    return _to_response_dict(campaign, 0, 0)


def update_campaign(
    db: Session,
    campaign_id: int,
    data: CampaignUpdate,
    current_user: User,
) -> dict:
    campaign = get_owned_campaign(db, campaign_id, current_user)
    fields = data.model_fields_set

    if "name" in fields:
        if data.name is None:
            raise HTTPException(status_code=422, detail="Campaign name cannot be null.")
        campaign.name = data.name
    if "description" in fields:
        campaign.description = data.description

    try:
        db.commit()
        db.refresh(campaign)
    except IntegrityError as exc:
        db.rollback()
        if is_unique_violation(
            exc,
            constraint_name="uq_campaigns_user_id_name",
            sqlite_target="campaigns.user_id, campaigns.name",
        ):
            raise HTTPException(
                status_code=409,
                detail="A campaign with this name already exists.",
            ) from exc
        raise

    stats_map = _campaign_stats_map(db, current_user.id)
    return _to_response_dict(campaign, *stats_map.get(campaign.id, (0, 0)))


def delete_campaign(db: Session, campaign_id: int, current_user: User) -> dict:
    campaign = get_owned_campaign(db, campaign_id, current_user)
    db.delete(campaign)
    db.commit()
    return {"message": "Campaign deleted successfully."}
