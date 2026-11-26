from datetime import datetime

from pydantic import BaseModel

from app.models.application import ApplicationStatus


class StatusCount(BaseModel):
    status: ApplicationStatus
    count: int


class MonthlyApplicationTrend(BaseModel):
    month: str
    applications: int
    interviews: int
    offers: int


class MonthlyActivityTrend(BaseModel):
    month: str
    applications: int
    resumes: int
    reports: int
    practice_sessions: int


class DashboardStatistics(BaseModel):
    total_applications: int
    submitted: int
    interviews_scheduled: int
    offers: int
    rejected: int
    success_rate: float
    conversion_rate: float
    status_breakdown: list[StatusCount]
    monthly_trends: list[MonthlyApplicationTrend]
    activity_trends: list[MonthlyActivityTrend]


class UpcomingInterview(BaseModel):
    id: int
    job_title: str
    company_name: str
    interview_at: datetime


class ActivityItem(BaseModel):
    id: int
    type: str
    title: str
    description: str
    occurred_at: datetime


class DashboardActivity(BaseModel):
    upcoming_interviews: list[UpcomingInterview]
    recent_activities: list[ActivityItem]
