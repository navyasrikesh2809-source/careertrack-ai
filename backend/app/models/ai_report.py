from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, ForeignKey, ForeignKeyConstraint, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class AIReport(Base):
    __tablename__ = "ai_reports"
    __table_args__ = (
        ForeignKeyConstraint(
            ["resume_id", "user_id"],
            ["resumes.id", "resumes.user_id"],
            name="fk_ai_reports_resume_owner",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["job_id", "user_id"],
            ["jobs.id", "jobs.user_id"],
            name="fk_ai_reports_job_owner",
            ondelete="CASCADE",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    resume_id: Mapped[int | None] = mapped_column(nullable=True)
    job_id: Mapped[int | None] = mapped_column(nullable=True)
    report_type: Mapped[str] = mapped_column(String(80), nullable=False)
    target_role: Mapped[str | None] = mapped_column(String(200))
    content: Mapped[dict[str, Any] | None] = mapped_column(JSON)
    feedback: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    user: Mapped["User"] = relationship(back_populates="ai_reports", foreign_keys=[user_id])
    resume: Mapped["Resume | None"] = relationship(
        back_populates="ai_reports",
        foreign_keys=[resume_id],
        primaryjoin="and_(AIReport.resume_id == Resume.id, AIReport.user_id == Resume.user_id)",
    )
    job: Mapped["Job | None"] = relationship(
        back_populates="ai_reports",
        foreign_keys=[job_id],
        primaryjoin="and_(AIReport.job_id == Job.id, AIReport.user_id == Job.user_id)",
    )
