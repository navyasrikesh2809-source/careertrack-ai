from datetime import datetime, timezone

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.models import (
    AIReport,
    Application,
    ApplicationStatus,
    PracticeSession,
    Resume,
)
from app.schemas.dashboard import (
    ActivityItem,
    DashboardActivity,
    DashboardStatistics,
    MonthlyActivityTrend,
    MonthlyApplicationTrend,
    StatusCount,
    UpcomingInterview,
)


def _month_expression(db: Session, column):
    if db.get_bind().dialect.name == "sqlite":
        return func.strftime("%Y-%m", column)
    return func.to_char(column, "YYYY-MM")


def _six_month_window(now: datetime) -> tuple[datetime, list[str]]:
    current = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    months: list[str] = []
    for offset in range(5, -1, -1):
        year = current.year
        month = current.month - offset
        while month <= 0:
            year -= 1
            month += 12
        months.append(f"{year:04d}-{month:02d}")
    first_year, first_month = map(int, months[0].split("-"))
    return current.replace(year=first_year, month=first_month), months


def _activity_counts_by_month(
    db: Session,
    *,
    model,
    date_column,
    user_id: int,
    start: datetime,
) -> dict[str, int]:
    month = _month_expression(db, date_column)
    rows = db.execute(
        select(month.label("month"), func.count(model.id))
        .where(model.user_id == user_id, date_column >= start)
        .group_by(month)
    ).all()
    return {month_name: count for month_name, count in rows if month_name is not None}


def get_dashboard_statistics(db: Session, *, user_id: int) -> DashboardStatistics:
    now = datetime.now(timezone.utc)
    start, months = _six_month_window(now)
    status_rows = db.execute(
        select(Application.status, func.count(Application.id))
        .where(Application.user_id == user_id)
        .group_by(Application.status)
    ).all()
    counts = {status: count for status, count in status_rows}
    status_breakdown = [
        StatusCount(status=status, count=counts.get(status, 0))
        for status in ApplicationStatus
    ]
    total = sum(counts.values())
    submitted = total - counts.get(ApplicationStatus.WISHLIST, 0)
    offers = counts.get(ApplicationStatus.SELECTED, 0)
    rejected = counts.get(ApplicationStatus.REJECTED, 0)
    interview_stage = counts.get(ApplicationStatus.INTERVIEW, 0) + offers
    interviews_scheduled = db.scalar(
        select(func.count(Application.id)).where(
            Application.user_id == user_id,
            Application.interview_at >= now,
        )
    ) or 0

    app_month = _month_expression(db, Application.application_date)
    monthly_rows = db.execute(
        select(
            app_month.label("month"),
            func.count(Application.id),
            func.sum(
                case(
                    (
                        Application.status.in_(
                            [ApplicationStatus.INTERVIEW, ApplicationStatus.SELECTED]
                        ),
                        1,
                    ),
                    else_=0,
                )
            ),
            func.sum(
                case((Application.status == ApplicationStatus.SELECTED, 1), else_=0)
            ),
        )
        .where(
            Application.user_id == user_id,
            Application.application_date >= start,
        )
        .group_by(app_month)
    ).all()
    application_months = {
        month: {
            "applications": applications or 0,
            "interviews": interviews or 0,
            "offers": monthly_offers or 0,
        }
        for month, applications, interviews, monthly_offers in monthly_rows
        if month is not None
    }

    activity_sources = (
        ("applications", Application, Application.created_at),
        ("resumes", Resume, Resume.created_at),
        ("reports", AIReport, AIReport.created_at),
        ("practice_sessions", PracticeSession, PracticeSession.created_at),
    )
    activity_months = {month: {key: 0 for key, _, _ in activity_sources} for month in months}
    for key, model, date_column in activity_sources:
        for month, count in _activity_counts_by_month(
            db,
            model=model,
            date_column=date_column,
            user_id=user_id,
            start=start,
        ).items():
            if month in activity_months:
                activity_months[month][key] = count

    return DashboardStatistics(
        total_applications=total,
        submitted=submitted,
        interviews_scheduled=interviews_scheduled,
        offers=offers,
        rejected=rejected,
        success_rate=round((offers / submitted * 100) if submitted else 0, 1),
        conversion_rate=round((offers / interview_stage * 100) if interview_stage else 0, 1),
        status_breakdown=status_breakdown,
        monthly_trends=[
            MonthlyApplicationTrend(month=month, **application_months.get(
                month,
                {"applications": 0, "interviews": 0, "offers": 0},
            ))
            for month in months
        ],
        activity_trends=[
            MonthlyActivityTrend(month=month, **activity_months[month])
            for month in months
        ],
    )


def get_dashboard_activity(db: Session, *, user_id: int) -> DashboardActivity:
    now = datetime.now(timezone.utc)
    upcoming = db.scalars(
        select(Application)
        .where(Application.user_id == user_id, Application.interview_at >= now)
        .order_by(Application.interview_at.asc())
        .limit(5)
    ).all()
    activities: list[ActivityItem] = []
    for application in db.scalars(
        select(Application)
        .where(Application.user_id == user_id)
        .order_by(Application.updated_at.desc())
        .limit(10)
    ):
        activities.append(
            ActivityItem(
                id=application.id,
                type="application",
                title=f"Application: {application.job_title}",
                description=f"{application.company_name} · {application.status.value}",
                occurred_at=application.updated_at,
            )
        )
    for resume in db.scalars(
        select(Resume)
        .where(Resume.user_id == user_id)
        .order_by(Resume.created_at.desc())
        .limit(10)
    ):
        activities.append(
            ActivityItem(
                id=resume.id,
                type="resume",
                title="Resume uploaded",
                description=resume.file_name,
                occurred_at=resume.created_at,
            )
        )
    for report in db.scalars(
        select(AIReport)
        .where(AIReport.user_id == user_id)
        .order_by(AIReport.created_at.desc())
        .limit(10)
    ):
        activities.append(
            ActivityItem(
                id=report.id,
                type="ai_report",
                title="AI report created",
                description=report.report_type.replace("_", " ").title(),
                occurred_at=report.created_at,
            )
        )
    for session in db.scalars(
        select(PracticeSession)
        .where(PracticeSession.user_id == user_id)
        .order_by(PracticeSession.started_at.desc())
        .limit(10)
    ):
        activities.append(
            ActivityItem(
                id=session.id,
                type="practice_session",
                title="Interview practice completed" if session.is_completed else "Interview practice started",
                description=session.role or session.category or "Practice session",
                occurred_at=session.completed_at or session.started_at,
            )
        )
    activities.sort(key=lambda activity: activity.occurred_at, reverse=True)

    return DashboardActivity(
        upcoming_interviews=[
            UpcomingInterview(
                id=application.id,
                job_title=application.job_title,
                company_name=application.company_name,
                interview_at=application.interview_at,
            )
            for application in upcoming
            if application.interview_at is not None
        ],
        recent_activities=activities[:10],
    )
