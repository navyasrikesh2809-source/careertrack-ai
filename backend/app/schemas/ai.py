from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


InterviewCategory = Literal[
    "Python",
    "React",
    "JavaScript",
    "SQL",
    "FastAPI",
    "Database management",
    "REST APIs",
    "Data structures",
    "HR interviews",
    "Behavioral interviews",
]


class ResumeAnalysis(BaseModel):
    model_config = ConfigDict(extra="forbid")

    extracted_skills: list[str] = Field(max_length=40)
    technical_skills: list[str] = Field(max_length=40)
    relevant_experience: list[str] = Field(max_length=20)
    education_summary: str = Field(max_length=3000)
    missing_skills: list[str] = Field(max_length=40)
    improvement_suggestions: list[str] = Field(max_length=30)
    formatting_feedback: list[str] = Field(max_length=20)
    suggested_learning_areas: list[str] = Field(max_length=30)


class InterviewGenerationRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    target_role: str = Field(min_length=1, max_length=200)
    experience_level: str = Field(min_length=1, max_length=80)
    category: InterviewCategory
    count: int = Field(default=5, ge=1, le=10)


class GeneratedQuestion(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    suggested_answer: str = Field(min_length=1, max_length=5000)
    explanation: str = Field(min_length=1, max_length=3000)


class InterviewQuestionSet(BaseModel):
    questions: list[GeneratedQuestion] = Field(min_length=1, max_length=10)


class InterviewGenerationResponse(InterviewQuestionSet):
    provider: str


class SavedQuestionCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    category: InterviewCategory
    experience_level: str = Field(min_length=1, max_length=80)
    question: str = Field(min_length=1, max_length=2000)
    suggested_answer: str = Field(min_length=1, max_length=5000)
    explanation: str = Field(min_length=1, max_length=3000)


class SavedQuestionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: str
    experience_level: str | None
    question: str
    suggested_answer: str | None
    explanation: str | None
    is_saved: bool
    created_at: datetime


class SavedQuestionListResponse(BaseModel):
    items: list[SavedQuestionRead]


class PracticeSessionCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    role: str = Field(min_length=1, max_length=200)
    category: InterviewCategory
    score: float | None = Field(default=None, ge=0, le=100)
    is_completed: bool = True
    started_at: datetime | None = None
    completed_at: datetime | None = None

    @model_validator(mode="after")
    def completed_after_start(self) -> "PracticeSessionCreate":
        if (
            self.started_at is not None
            and self.completed_at is not None
            and self.completed_at < self.started_at
        ):
            raise ValueError("Completion time cannot be earlier than the start time.")
        return self


class PracticeSessionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str | None
    category: str | None
    score: float | None
    is_completed: bool
    started_at: datetime
    completed_at: datetime | None
    created_at: datetime


class PracticeSessionListResponse(BaseModel):
    items: list[PracticeSessionRead]


class AIJobSuggestions(BaseModel):
    skill_gap_suggestions: list[str] = Field(max_length=30)


class AIJobAnalysis(BaseModel):
    verified_requirements: list[str]
    ai_skill_gap_suggestions: list[str]
    provider: str


class AIReportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    report_type: str
    target_role: str | None
    resume_id: int | None
    job_id: int | None
    content: dict[str, Any] | None
    feedback: str | None
    created_at: datetime


class AIReportListResponse(BaseModel):
    items: list[AIReportRead]
