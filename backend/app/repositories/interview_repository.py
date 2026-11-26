from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import InterviewQuestion, PracticeSession


def list_saved_questions(db: Session, *, user_id: int) -> list[InterviewQuestion]:
    return list(
        db.scalars(
            select(InterviewQuestion)
            .where(
                InterviewQuestion.user_id == user_id,
                InterviewQuestion.is_saved.is_(True),
            )
            .order_by(InterviewQuestion.created_at.desc(), InterviewQuestion.id.desc())
        ).all()
    )


def list_practice_sessions(db: Session, *, user_id: int) -> list[PracticeSession]:
    return list(
        db.scalars(
            select(PracticeSession)
            .where(PracticeSession.user_id == user_id)
            .order_by(PracticeSession.started_at.desc(), PracticeSession.id.desc())
        ).all()
    )
