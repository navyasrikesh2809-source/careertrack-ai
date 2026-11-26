from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Resume


def list_resumes(db: Session, *, user_id: int) -> list[Resume]:
    return list(
        db.scalars(
            select(Resume)
            .where(Resume.user_id == user_id)
            .order_by(Resume.created_at.desc(), Resume.id.desc())
        ).all()
    )


def get_resume(db: Session, *, user_id: int, resume_id: int) -> Resume | None:
    return db.scalar(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user_id)
    )


def make_primary(db: Session, *, user_id: int, resume_id: int) -> Resume | None:
    resume = get_resume(db, user_id=user_id, resume_id=resume_id)
    if resume is None:
        return None
    db.query(Resume).filter(Resume.user_id == user_id, Resume.is_primary.is_(True)).update(
        {Resume.is_primary: False},
        synchronize_session="fetch",
    )
    resume.is_primary = True
    db.commit()
    db.refresh(resume)
    return resume
