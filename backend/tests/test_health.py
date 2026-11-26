from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_application_starts() -> None:
    assert app.title == "CareerTrack AI"


def test_root_endpoint() -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["name"] == "CareerTrack AI"
    assert response.json()["api"] == "/api/v1"
    assert response.json()["documentation"] == "/docs"


def test_health_endpoint() -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_readiness_endpoint_reports_unconfigured_dependencies() -> None:
    response = client.get("/api/v1/health/ready")

    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "not_ready"
    assert body["application"] == "ready"
    assert body["dependencies"]["database"] in {"not_configured", "unavailable"}


def test_readiness_checks_active_database_connection(monkeypatch) -> None:
    from sqlalchemy import create_engine

    test_engine = create_engine("sqlite:///:memory:")
    monkeypatch.setattr("app.db.session.engine", test_engine)

    response = client.get("/api/v1/health/ready")

    assert response.status_code == 503
    assert response.json()["dependencies"]["database"] == "available"
    test_engine.dispose()


def test_invalid_endpoint_returns_consistent_not_found() -> None:
    response = client.get("/api/v1/does-not-exist")

    assert response.status_code == 404
    body = response.json()
    assert body["error"]["code"] == "not_found"
    assert body["error"]["message"]


def test_request_validation_error_returns_consistent_error_shape() -> None:
    from app.main import app as test_app

    @test_app.post("/api/v1/test-validation")
    async def test_validation(value: int) -> dict:
        return {"value": value}

    response = client.post("/api/v1/test-validation", json={})

    assert response.status_code == 422
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert body["error"]["fields"]
