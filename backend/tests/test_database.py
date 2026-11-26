import pytest
from sqlalchemy import create_engine, delete, event, inspect, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.base import Base
from app.models import (
    AIReport,
    Application,
    ApplicationStatus,
    InterviewQuestion,
    Job,
    Notification,
    PracticeSession,
    Profile,
    Resume,
    User,
)


@pytest.fixture
def db_engine():
    test_engine = create_engine("sqlite:///:memory:")

    @event.listens_for(test_engine, "connect")
    def enable_foreign_keys(connection, _record):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(test_engine)
    yield test_engine
    Base.metadata.drop_all(test_engine)
    test_engine.dispose()


def test_database_connection_and_core_and_auth_tables(db_engine) -> None:
    with db_engine.connect() as connection:
        assert connection.execute(text("SELECT 1")).scalar_one() == 1

    assert set(inspect(db_engine).get_table_names()) == {
        "users",
        "profiles",
        "jobs",
        "applications",
        "resumes",
        "ai_reports",
        "interview_questions",
        "practice_sessions",
        "notifications",
        "password_reset_tokens",
        "revoked_tokens",
    }


def test_owned_tables_require_cascading_user_foreign_keys(db_engine) -> None:
    for table_name in (
        "profiles",
        "jobs",
        "applications",
        "resumes",
        "ai_reports",
        "interview_questions",
        "practice_sessions",
        "notifications",
    ):
        table = Base.metadata.tables[table_name]
        assert table.c.user_id.nullable is False
        user_foreign_key = next(
            foreign_key
            for foreign_key in table.c.user_id.foreign_keys
            if foreign_key.target_fullname == "users.id"
        )
        assert user_foreign_key.ondelete == "CASCADE"

    assert Base.metadata.tables["applications"].c.status.index
    assert Base.metadata.tables["applications"].c.application_date.index
    assert Base.metadata.tables["users"].c.email.index


def test_models_create_relationships_and_use_application_enum(db_engine) -> None:
    assert [status.value for status in ApplicationStatus] == [
        "Wishlist",
        "Applied",
        "Assessment",
        "Interview",
        "Selected",
        "Rejected",
        "Withdrawn",
    ]

    with Session(db_engine) as session:
        user = User(email="owner@example.com", hashed_password="hashed")
        profile = Profile(full_name="Career Seeker", target_role="Engineer")
        job = Job(user=user, title="Engineer", company="Example Inc.")
        application = Application(
            user=user,
            job=job,
            job_title="Engineer",
            company_name="Example Inc.",
        )
        resume = Resume(
            user=user,
            file_name="resume.pdf",
            storage_path="users/1/resume.pdf",
            file_size=1200,
            is_primary=True,
        )
        report = AIReport(
            user=user,
            resume=resume,
            job=job,
            report_type="resume_analysis",
            content={"score": 90},
        )
        user.profile = profile
        user.jobs.append(job)
        user.applications.append(application)
        user.resumes.append(resume)
        user.ai_reports.append(report)
        user.interview_questions.append(
            InterviewQuestion(category="behavioral", question="Tell me about yourself")
        )
        user.practice_sessions.append(PracticeSession(role="Engineer", category="technical"))
        user.notifications.append(Notification(title="Welcome", message="Ready", type="system"))

        session.add(user)
        session.commit()

        assert user.profile.user_id == user.id
        assert application.job is job
        assert report.resume is resume
        assert report.job is job
        assert application.status is ApplicationStatus.WISHLIST
        assert session.scalar(select(Application.status)) is ApplicationStatus.WISHLIST
        assert len(user.jobs) == 1


def test_owner_foreign_keys_prevent_cross_user_references(db_engine) -> None:
    with Session(db_engine) as session:
        first_user = User(email="first@example.com", hashed_password="hashed")
        second_user = User(email="second@example.com", hashed_password="hashed")
        session.add_all([first_user, second_user])
        session.flush()

        job = Job(user_id=first_user.id, title="Private", company="First")
        session.add(job)
        session.flush()

        cross_user_application = Application(
            user_id=second_user.id,
            job_id=job.id,
            job_title="Private",
            company_name="First",
        )
        session.add(cross_user_application)
        with pytest.raises(IntegrityError):
            session.flush()


def test_ai_report_cannot_reference_another_users_resume_or_job(db_engine) -> None:
    with Session(db_engine) as session:
        owner = User(email="owner@example.com", hashed_password="hashed")
        other_user = User(email="other@example.com", hashed_password="hashed")
        session.add_all([owner, other_user])
        session.flush()
        resume = Resume(
            user_id=owner.id,
            file_name="resume.pdf",
            storage_path="resume.pdf",
            file_size=100,
        )
        job = Job(user_id=owner.id, title="Engineer", company="Example")
        session.add_all([resume, job])
        session.flush()

        report_for_other_owner = AIReport(
            user_id=other_user.id,
            resume_id=resume.id,
            report_type="resume_analysis",
        )
        session.add(report_for_other_owner)
        with pytest.raises(IntegrityError):
            session.flush()


def test_user_delete_cascades_to_all_owned_records(db_engine) -> None:
    with Session(db_engine) as session:
        user = User(
            email="delete@example.com",
            hashed_password="hashed",
            profile=Profile(full_name="Delete Me"),
            jobs=[Job(title="Engineer", company="Example")],
            resumes=[
                Resume(file_name="resume.pdf", storage_path="resume.pdf", file_size=100)
            ],
            interview_questions=[InterviewQuestion(category="general", question="Question?")],
            practice_sessions=[PracticeSession(role="Engineer")],
            notifications=[Notification(title="Alert", message="Message", type="system")],
        )
        session.add(user)
        session.flush()

        session.execute(delete(User).where(User.id == user.id))
        session.commit()

        for model in (
            User,
            Profile,
            Job,
            Application,
            Resume,
            AIReport,
            InterviewQuestion,
            PracticeSession,
            Notification,
        ):
            assert session.scalar(select(model.id).limit(1)) is None
