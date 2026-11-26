from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas.dashboard import DashboardActivity, DashboardStatistics
from app.services.dashboard_service import get_dashboard_activity, get_dashboard_statistics


router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/statistics", response_model=DashboardStatistics)
def dashboard_statistics(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardStatistics:
    return get_dashboard_statistics(db, user_id=user.id)


@router.get("/activity", response_model=DashboardActivity)
def dashboard_activity(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardActivity:
    return get_dashboard_activity(db, user_id=user.id)
