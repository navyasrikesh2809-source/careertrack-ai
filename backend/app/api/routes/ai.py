from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models import AIReport, Resume, User
from app.repositories import ai_report_repository, resume_repository
from app.schemas.ai import (
    AIReportListResponse,
    AIReportRead,
    InterviewGenerationRequest,
    InterviewGenerationResponse,
)
from app.services.ai_service import AI_DISCLAIMER, AIServiceError, analyze_resume
from app.services.interview_service import analyze_job_description, generate_interview_questions
from app.services.resume_parser import InvalidResumePDF, MAX_RESUME_SIZE, extract_resume_text


router = APIRouter(prefix="/ai", tags=["ai"])


@router.post(
    "/generate-interview-questions",
    response_model=InterviewGenerationResponse,
)
def generate_interview_questions_endpoint(
    payload: InterviewGenerationRequest,
    user: User = Depends(get_current_user),
) -> InterviewGenerationResponse:
    try:
        question_set, provider = generate_interview_questions(payload)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return InterviewGenerationResponse(
        questions=question_set.questions,
        provider=provider,
    )


@router.post(
    "/analyze-resume",
    response_model=AIReportRead,
    status_code=status.HTTP_201_CREATED,
)
def analyze_resume_endpoint(
    target_role: Annotated[str, Form(min_length=1, max_length=200)],
    resume_id: Annotated[int | None, Form()] = None,
    file: Annotated[UploadFile | None, File()] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AIReportRead:
    target_role = target_role.strip()
    if not target_role:
        raise HTTPException(status_code=422, detail="A target role is required.")
    if (resume_id is None) == (file is None):
        raise HTTPException(
            status_code=422,
            detail="Provide either an owned resume_id or one inline PDF, but not both.",
        )

    owned_resume: Resume | None = None
    if resume_id is not None:
        owned_resume = resume_repository.get_resume(
            db,
            user_id=user.id,
            resume_id=resume_id,
        )
        if owned_resume is None:
            raise HTTPException(status_code=404, detail="Resume not found.")
        resume_text = owned_resume.extracted_text or ""
        if not resume_text.strip():
            raise HTTPException(
                status_code=422,
                detail="No selectable text was extracted from this resume. Upload a text-based PDF.",
            )
    else:
        assert file is not None
        content = file.file.read(MAX_RESUME_SIZE + 1)
        try:
            resume_text = extract_resume_text(file.filename, content)
        except InvalidResumePDF as exc:
            raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
        if not resume_text.strip():
            raise HTTPException(
                status_code=422,
                detail="No selectable text was extracted from this PDF.",
            )

    try:
        analysis, provider = analyze_resume(resume_text, target_role)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    content = analysis.model_dump()
    content["provider"] = provider
    report = AIReport(
        user_id=user.id,
        resume_id=owned_resume.id if owned_resume is not None else None,
        report_type="resume_analysis",
        target_role=target_role,
        content=content,
        feedback=AI_DISCLAIMER,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return AIReportRead.model_validate(report)


@router.post(
    "/analyze-job",
    response_model=AIReportRead,
    status_code=status.HTTP_201_CREATED,
)
def analyze_job_endpoint(
    job_description: Annotated[str, Form(min_length=20, max_length=30000)],
    resume_id: Annotated[int | None, Form()] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AIReportRead:
    job_description = job_description.strip()
    if len(job_description) < 20:
        raise HTTPException(status_code=422, detail="Provide a longer job description.")

    resume: Resume | None = None
    if resume_id is not None:
        resume = resume_repository.get_resume(
            db,
            user_id=user.id,
            resume_id=resume_id,
        )
        if resume is None:
            raise HTTPException(status_code=404, detail="Resume not found.")
        if not (resume.extracted_text or "").strip():
            raise HTTPException(
                status_code=422,
                detail="No selectable text was extracted from this resume.",
            )

    try:
        analysis, provider = analyze_job_description(
            job_description,
            resume.extracted_text if resume is not None else None,
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    content = analysis.model_dump()
    content["provider"] = provider
    report = AIReport(
        user_id=user.id,
        resume_id=resume.id if resume is not None else None,
        report_type="job_analysis",
        content=content,
        feedback=AI_DISCLAIMER,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return AIReportRead.model_validate(report)


@router.get("/reports", response_model=AIReportListResponse)
def list_ai_reports(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AIReportListResponse:
    return AIReportListResponse(
        items=[
            AIReportRead.model_validate(report)
            for report in ai_report_repository.list_reports(db, user_id=user.id)
        ]
    )


@router.get("/reports/{report_id}", response_model=AIReportRead)
def get_ai_report(
    report_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AIReportRead:
    report = ai_report_repository.get_report(
        db,
        user_id=user.id,
        report_id=report_id,
    )
    if report is None:
        raise HTTPException(status_code=404, detail="AI report not found.")
    return AIReportRead.model_validate(report)
