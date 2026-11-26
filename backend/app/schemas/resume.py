from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ResumeSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    file_name: str
    file_size: int
    is_primary: bool
    created_at: datetime


class ResumeDetail(ResumeSummary):
    extracted_text: str | None


class ResumeListResponse(BaseModel):
    items: list[ResumeSummary]
