from datetime import datetime, timezone
from math import ceil

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.application import ApplicationStatus


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    job_id: int | None = None
    job_title: str = Field(min_length=1, max_length=250)
    company_name: str = Field(min_length=1, max_length=250)
    job_description: str | None = None
    location: str | None = Field(default=None, max_length=250)
    employment_type: str | None = Field(default=None, max_length=80)
    salary_range: str | None = Field(default=None, max_length=120)
    application_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: ApplicationStatus = ApplicationStatus.WISHLIST
    job_url: str | None = Field(default=None, max_length=2000)
    notes: str | None = None
    interview_at: datetime | None = None


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    job_id: int | None = None
    job_title: str | None = Field(default=None, min_length=1, max_length=250)
    company_name: str | None = Field(default=None, min_length=1, max_length=250)
    job_description: str | None = None
    location: str | None = Field(default=None, max_length=250)
    employment_type: str | None = Field(default=None, max_length=80)
    salary_range: str | None = Field(default=None, max_length=120)
    application_date: datetime | None = None
    status: ApplicationStatus | None = None
    job_url: str | None = Field(default=None, max_length=2000)
    notes: str | None = None
    interview_at: datetime | None = None

    @model_validator(mode="after")
    def require_changes(self) -> "ApplicationUpdate":
        if not self.model_fields_set:
            raise ValueError("Provide at least one application field to update.")
        if "status" in self.model_fields_set and self.status is None:
            raise ValueError("Status cannot be null.")
        if "job_title" in self.model_fields_set and self.job_title is None:
            raise ValueError("Job title cannot be null.")
        if "company_name" in self.model_fields_set and self.company_name is None:
            raise ValueError("Company name cannot be null.")
        return self


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    job_id: int | None
    job_title: str
    company_name: str
    job_description: str | None
    location: str | None
    employment_type: str | None
    salary_range: str | None
    application_date: datetime | None
    status: ApplicationStatus
    job_url: str | None
    notes: str | None
    interview_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int
    pages: int

    @classmethod
    def build(
        cls,
        *,
        items: list[ApplicationResponse],
        total: int,
        page: int,
        page_size: int,
    ) -> "ApplicationListResponse":
        return cls(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            pages=ceil(total / page_size),
        )
