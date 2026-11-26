from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Application, ApplicationStatus, Job, Notification
from app.repositories import application_repository
from app.schemas.application import ApplicationCreate, ApplicationUpdate


class RelatedJobNotFoundError(Exception):
    pass


def _validate_job_owner(db: Session, *, job_id: int | None, user_id: int) -> None:
    if job_id is None:
        return
    job_exists = db.scalar(
        select(Job.id).where(Job.id == job_id, Job.user_id == user_id)
    )
    if job_exists is None:
        raise RelatedJobNotFoundError


def _notifications_for_application(
    application: Application,
    *,
    status_changed: bool,
    interview_scheduled: bool,
) -> list[Notification]:
    notifications: list[Notification] = []
    if status_changed and application.status in {
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.SELECTED,
    }:
        notifications.append(
            Notification(
                user_id=application.user_id,
                title=f"Application status: {application.status.value}",
                message=f"{application.job_title} at {application.company_name} is now {application.status.value.lower()}.",
                type="application_status",
            )
        )
    if interview_scheduled:
        notifications.append(
            Notification(
                user_id=application.user_id,
                title="Interview scheduled",
                message=f"An interview for {application.job_title} at {application.company_name} has been scheduled.",
                type="application_interview",
            )
        )
    return notifications


def create_application(
    db: Session,
    *,
    user_id: int,
    payload: ApplicationCreate,
) -> Application:
    _validate_job_owner(db, job_id=payload.job_id, user_id=user_id)
    application = Application(user_id=user_id, **payload.model_dump())
    db.add(application)
    db.flush()
    db.add_all(
        _notifications_for_application(
            application,
            status_changed=application.status
            in {ApplicationStatus.INTERVIEW, ApplicationStatus.SELECTED},
            interview_scheduled=application.interview_at is not None,
        )
    )
    db.commit()
    db.refresh(application)
    return application


def update_application(
    db: Session,
    *,
    user_id: int,
    application_id: int,
    payload: ApplicationUpdate,
) -> Application | None:
    application = application_repository.get_application(
        db, user_id=user_id, application_id=application_id
    )
    if application is None:
        return None

    changes = payload.model_dump(exclude_unset=True)
    if "job_id" in changes:
        _validate_job_owner(db, job_id=changes["job_id"], user_id=user_id)

    previous_status = application.status
    previous_interview_at = application.interview_at
    for field, value in changes.items():
        setattr(application, field, value)

    notifications = _notifications_for_application(
        application,
        status_changed=application.status != previous_status,
        interview_scheduled=(
            application.interview_at is not None
            and application.interview_at != previous_interview_at
        ),
    )
    db.add_all(notifications)
    db.commit()
    db.refresh(application)
    return application
