from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Application, ApplicationStatus


def list_applications(
    db: Session,
    *,
    user_id: int,
    page: int,
    page_size: int,
    search: str | None,
    status: ApplicationStatus | None,
    sort_order: str,
) -> tuple[list[Application], int]:
    filters = [Application.user_id == user_id]
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Application.job_title.ilike(pattern),
                Application.company_name.ilike(pattern),
            )
        )
    if status is not None:
        filters.append(Application.status == status)

    statement = select(Application).where(*filters)
    date_column = Application.application_date
    order_column = date_column.desc() if sort_order == "desc" else date_column.asc()
    statement = statement.order_by(order_column, Application.id.desc())
    applications = db.scalars(statement.offset((page - 1) * page_size).limit(page_size)).all()
    total = db.scalar(select(func.count(Application.id)).where(*filters)) or 0
    return list(applications), total


def get_application(db: Session, *, user_id: int, application_id: int) -> Application | None:
    return db.scalar(
        select(Application).where(
            Application.id == application_id,
            Application.user_id == user_id,
        )
    )
