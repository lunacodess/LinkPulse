from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.campaign import CampaignCreate, CampaignResponse, CampaignUpdate
from app.services.campaign_service import (
    create_campaign,
    delete_campaign,
    list_campaigns,
    update_campaign,
)

router = APIRouter(prefix="/campaigns", tags=["Campaigns"])


@router.get("/", response_model=list[CampaignResponse])
def get_user_campaigns(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_campaigns(db, current_user)


@router.post("/", response_model=CampaignResponse, status_code=201)
def create_user_campaign(
    campaign_data: CampaignCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_campaign(db, campaign_data, current_user)


@router.patch("/{campaign_id}", response_model=CampaignResponse)
def update_user_campaign(
    campaign_id: int,
    campaign_data: CampaignUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_campaign(db, campaign_id, campaign_data, current_user)


@router.delete("/{campaign_id}")
def delete_user_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return delete_campaign(db, campaign_id, current_user)
