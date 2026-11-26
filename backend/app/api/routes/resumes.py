from io import BytesIO
from logging import getLogger
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models import Resume, User
from app.repositories import resume_repository
from app.schemas.resume import ResumeDetail, ResumeListResponse, ResumeSummary
from app.services import resume_storage
from app.services.resume_parser import InvalidResumePDF, MAX_RESUME_SIZE, extract_resume_text
from app.services.resume_storage import ResumeStorageError


logger = getLogger(__name__)
router = APIRouter(prefix="/resumes", tags=["resumes"])


def _get_owned_resume(
    db: Session,
    *,
    user_id: int,
    resume_id: int,
) -> Resume:
    resume = resume_repository.get_resume(db, user_id=user_id, resume_id=resume_id)
    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")
    return resume


@router.get("", response_model=ResumeListResponse)
def list_resumes(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeListResponse:
    return ResumeListResponse(
        items=[
            ResumeSummary.model_validate(resume)
            for resume in resume_repository.list_resumes(db, user_id=user.id)
        ]
    )


@router.post("", response_model=ResumeDetail, status_code=status.HTTP_201_CREATED)
def upload_resume(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeDetail:
    content = file.file.read(MAX_RESUME_SIZE + 1)
    try:
        extracted_text = extract_resume_text(file.filename, content)
    except InvalidResumePDF as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    file_name = (file.filename or "").replace("\\", "/").rsplit("/", 1)[-1].strip()

    try:
        storage_path = resume_storage.save_resume(user.id, content)
    except ResumeStorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    resume = Resume(
        user_id=user.id,
        file_name=file_name,
        storage_path=storage_path,
        extracted_text=extracted_text,
        file_size=len(content),
        is_primary=False,
    )
    try:
        db.add(resume)
        db.commit()
        db.refresh(resume)
    except SQLAlchemyError:
        db.rollback()
        try:
            resume_storage.delete_resume_file(storage_path)
        except ResumeStorageError:
            logger.exception("Could not clean up uploaded resume after database failure")
        raise
    return ResumeDetail.model_validate(resume)


@router.get("/{resume_id}", response_model=ResumeDetail)
def get_resume(
    resume_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeDetail:
    return ResumeDetail.model_validate(
        _get_owned_resume(db, user_id=user.id, resume_id=resume_id)
    )


@router.get("/{resume_id}/download")
def download_resume(
    resume_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    resume = _get_owned_resume(db, user_id=user.id, resume_id=resume_id)
    try:
        content = resume_storage.read_resume(resume.storage_path)
    except ResumeStorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    encoded_name = quote(resume.file_name.encode("utf-8"))
    return StreamingResponse(
        BytesIO(content),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_name}",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.patch("/{resume_id}/primary", response_model=ResumeSummary)
def set_primary_resume(
    resume_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeSummary:
    resume = resume_repository.make_primary(db, user_id=user.id, resume_id=resume_id)
    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")
    return ResumeSummary.model_validate(resume)


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    resume = _get_owned_resume(db, user_id=user.id, resume_id=resume_id)
    try:
        resume_storage.delete_resume_file(resume.storage_path)
    except ResumeStorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    db.delete(resume)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
