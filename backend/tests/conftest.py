from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings
from app.db.base import Base
from app.main import app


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
    monkeypatch.setattr(
        settings,
        "secret_key",
        SecretStr("test-only-secret-key-not-for-production"),
    )
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "smtp_host", None)
    monkeypatch.setattr(settings, "smtp_from_email", None)
    monkeypatch.setattr(settings, "llm_api_key", None)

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
