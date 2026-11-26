from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AIReport


def list_reports(db: Session, *, user_id: int) -> list[AIReport]:
    return list(
        db.scalars(
            select(AIReport)
            .where(AIReport.user_id == user_id)
            .order_by(AIReport.created_at.desc(), AIReport.id.desc())
        ).all()
    )


def get_report(db: Session, *, user_id: int, report_id: int) -> AIReport | None:
    return db.scalar(
        select(AIReport).where(
            AIReport.id == report_id,
            AIReport.user_id == user_id,
        )
    )
