from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models import InterviewQuestion, PracticeSession, User
from app.repositories import interview_repository
from app.schemas.ai import (
    PracticeSessionCreate,
    PracticeSessionListResponse,
    PracticeSessionRead,
    SavedQuestionCreate,
    SavedQuestionListResponse,
    SavedQuestionRead,
)


router = APIRouter(prefix="/interviews", tags=["interviews"])


@router.post(
    "/questions",
    response_model=SavedQuestionRead,
    status_code=status.HTTP_201_CREATED,
)
def save_interview_question(
    payload: SavedQuestionCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SavedQuestionRead:
    question = InterviewQuestion(
        user_id=user.id,
        is_saved=True,
        **payload.model_dump(),
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return SavedQuestionRead.model_validate(question)


@router.get("/questions", response_model=SavedQuestionListResponse)
def list_interview_questions(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SavedQuestionListResponse:
    return SavedQuestionListResponse(
        items=[
            SavedQuestionRead.model_validate(question)
            for question in interview_repository.list_saved_questions(
                db,
                user_id=user.id,
            )
        ]
    )


@router.post(
    "/sessions",
    response_model=PracticeSessionRead,
    status_code=status.HTTP_201_CREATED,
)
def create_practice_session(
    payload: PracticeSessionCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PracticeSessionRead:
    now = datetime.now(timezone.utc)
    started_at = payload.started_at or now
    completed_at = (
        (payload.completed_at or now)
        if payload.is_completed
        else None
    )
    session = PracticeSession(
        user_id=user.id,
        role=payload.role.strip(),
        category=payload.category,
        score=payload.score,
        is_completed=payload.is_completed,
        started_at=started_at,
        completed_at=completed_at,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return PracticeSessionRead.model_validate(session)


@router.get("/sessions", response_model=PracticeSessionListResponse)
def list_practice_sessions(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PracticeSessionListResponse:
    return PracticeSessionListResponse(
        items=[
            PracticeSessionRead.model_validate(session)
            for session in interview_repository.list_practice_sessions(
                db,
                user_id=user.id,
            )
        ]
    )
