from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models import User
from app.repositories import notification_repository
from app.schemas.notification import (
    NotificationListResponse,
    NotificationRead,
    NotificationsMarkedRead,
)


router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=NotificationListResponse)
def list_notifications(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationListResponse:
    return NotificationListResponse(
        items=[
            NotificationRead.model_validate(item)
            for item in notification_repository.list_notifications(db, user_id=user.id)
        ],
        unread_count=notification_repository.unread_count(db, user_id=user.id),
    )


@router.patch("/read-all", response_model=NotificationsMarkedRead)
def mark_all_notifications_read(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationsMarkedRead:
    return NotificationsMarkedRead(
        updated_count=notification_repository.mark_all_read(db, user_id=user.id)
    )


@router.patch("/{notification_id}/read", response_model=NotificationRead)
def mark_notification_read(
    notification_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationRead:
    notification = notification_repository.get_notification(
        db,
        user_id=user.id,
        notification_id=notification_id,
    )
    if notification is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return NotificationRead.model_validate(notification)
