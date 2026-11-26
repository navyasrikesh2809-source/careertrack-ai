from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.db.session as db_session
from app.core.config import get_settings
from app.db.base import Base
from app.main import app
from app.models import Profile, User


@pytest.fixture
def auth_client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(test_engine, "connect")
    def enable_foreign_keys(connection, _record) -> None:
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(test_engine)
    monkeypatch.setattr("app.db.session.engine", test_engine)
    monkeypatch.setattr(
        "app.db.session.SessionLocal",
        sessionmaker(autocommit=False, autoflush=False, bind=test_engine),
    )
    settings = get_settings()
    monkeypatch.setattr(settings, "secret_key", SecretStr("test-only-secret-key-not-for-production"))
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "smtp_host", None)
    monkeypatch.setattr(settings, "smtp_from_email", None)

    from app.api.routes import auth as auth_routes

    for limiter in (
        auth_routes.register_limiter,
        auth_routes.login_limiter,
        auth_routes.logout_limiter,
        auth_routes.forgot_password_limiter,
        auth_routes.reset_password_limiter,
        auth_routes.me_limiter,
    ):
        limiter.clear()

    with TestClient(app) as client:
        yield client
    Base.metadata.drop_all(test_engine)
    test_engine.dispose()


def register(client: TestClient, email: str = "person@example.com") -> dict:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "SecurePassword123!",
            "full_name": "Career Seeker",
        },
    )
    assert response.status_code == 201
    return response.json()


def test_registration_creates_user_profile_and_authenticated_token(
    auth_client: TestClient,
) -> None:
    result = register(auth_client)

    assert result["token_type"] == "bearer"
    assert result["user"]["email"] == "person@example.com"
    with Session(db_session.engine) as db:
        user = db.scalar(select(User).where(User.email == "person@example.com"))
        assert user is not None
        assert user.hashed_password.startswith("$argon2")
        assert user.hashed_password != "SecurePassword123!"
    response = auth_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {result['access_token']}"},
    )
    assert response.status_code == 200
    assert response.json()["id"] == result["user"]["id"]
    profile = auth_client.get(
        "/api/v1/profile",
        headers={"Authorization": f"Bearer {result['access_token']}"},
    )
    assert profile.status_code == 200
    assert profile.json()["full_name"] == "Career Seeker"


def test_registration_rejects_duplicate_email(auth_client: TestClient) -> None:
    register(auth_client)

    duplicate = auth_client.post(
        "/api/v1/auth/register",
        json={
            "email": "PERSON@example.com",
            "password": "AnotherPassword123!",
            "full_name": "Duplicate Account",
        },
    )

    assert duplicate.status_code == 409


def test_login_validates_password_and_rejects_invalid_credentials(
    auth_client: TestClient,
) -> None:
    register(auth_client)
    response = auth_client.post(
        "/api/v1/auth/login",
        json={"email": "PERSON@example.com", "password": "SecurePassword123!"},
    )
    assert response.status_code == 200
    assert response.json()["access_token"]

    invalid = auth_client.post(
        "/api/v1/auth/login",
        json={"email": "person@example.com", "password": "WrongPassword123!"},
    )
    assert invalid.status_code == 401


def test_private_endpoints_require_a_valid_access_token(auth_client: TestClient) -> None:
    assert auth_client.get("/api/v1/auth/me").status_code == 401
    assert auth_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid-token"},
    ).status_code == 401


def test_registration_fails_before_creating_a_user_without_a_signing_secret(
    auth_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(get_settings(), "secret_key", None)

    response = auth_client.post(
        "/api/v1/auth/register",
        json={
            "email": "not-created@example.com",
            "password": "SecurePassword123!",
            "full_name": "No Secret",
        },
    )

    assert response.status_code == 503
    assert response.json()["error"]["message"].startswith("Authentication is not configured.")


def test_profile_updates_are_scoped_to_the_authenticated_user(
    auth_client: TestClient,
) -> None:
    first = register(auth_client, "first@example.com")
    second = register(auth_client, "second@example.com")
    update = auth_client.put(
        "/api/v1/profile",
        headers={"Authorization": f"Bearer {first['access_token']}"},
        json={"target_role": "Backend Engineer", "location": "Toronto"},
    )
    assert update.status_code == 200
    assert update.json()["target_role"] == "Backend Engineer"

    second_profile = auth_client.get(
        "/api/v1/profile",
        headers={"Authorization": f"Bearer {second['access_token']}"},
    )
    assert second_profile.status_code == 200
    assert second_profile.json()["target_role"] is None

    with Session(db_session.engine) as db:
        first_user = db.scalar(select(User).where(User.email == "first@example.com"))
        second_user = db.scalar(select(User).where(User.email == "second@example.com"))
        assert first_user is not None
        assert second_user is not None
        assert db.scalar(select(Profile).where(Profile.user_id == first_user.id)).target_role == (
            "Backend Engineer"
        )
        assert db.scalar(select(Profile).where(Profile.user_id == second_user.id)).target_role is None


def test_logout_revokes_the_current_access_token(auth_client: TestClient) -> None:
    result = register(auth_client)
    headers = {"Authorization": f"Bearer {result['access_token']}"}

    logout_response = auth_client.post("/api/v1/auth/logout", headers=headers)

    assert logout_response.status_code == 204
    assert auth_client.get("/api/v1/auth/me", headers=headers).status_code == 401


def test_development_password_reset_token_is_one_time_and_revokes_old_sessions(
    auth_client: TestClient,
) -> None:
    result = register(auth_client)
    forgot = auth_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "person@example.com"},
    )
    assert forgot.status_code == 202
    reset_token = forgot.json()["development_reset_token"]
    assert reset_token

    reset = auth_client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": reset_token,
            "password": "ReplacementPassword456!",
            "confirm_password": "ReplacementPassword456!",
        },
    )
    assert reset.status_code == 204
    assert auth_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {result['access_token']}"},
    ).status_code == 401
    assert auth_client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": reset_token,
            "password": "ThirdPassword789!",
            "confirm_password": "ThirdPassword789!",
        },
    ).status_code == 400


def test_password_recovery_hides_unknown_accounts_and_requires_smtp_in_production(
    auth_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    unknown_account = auth_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "unknown@example.com"},
    )
    assert unknown_account.status_code == 202
    assert "development_reset_token" not in unknown_account.json()

    monkeypatch.setattr(get_settings(), "app_env", "production")
    unavailable = auth_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "unknown@example.com"},
    )
    assert unavailable.status_code == 503


def test_auth_endpoints_are_rate_limited_and_security_headers_are_set(
    auth_client: TestClient,
) -> None:
    for _ in range(10):
        response = auth_client.post(
            "/api/v1/auth/login",
            json={"email": "missing@example.com", "password": "WrongPassword123!"},
        )
        assert response.status_code == 401

    limited = auth_client.post(
        "/api/v1/auth/login",
        json={"email": "missing@example.com", "password": "WrongPassword123!"},
    )
    assert limited.status_code == 429
    assert limited.headers["retry-after"] == "60"
    assert limited.headers["x-content-type-options"] == "nosniff"
