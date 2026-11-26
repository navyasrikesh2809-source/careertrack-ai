import json
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from pypdf import PdfWriter
from sqlalchemy import select

import app.db.session as db_session
from app.core.config import get_settings
from app.models import Resume
from app.services import ai_service, resume_storage
from app.services.ai_service import AIServiceError, analyze_resume


def register_user(client: TestClient, email: str) -> dict:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "SecurePassword123!",
            "full_name": "AI Tester",
        },
    )
    assert response.status_code == 201
    return response.json()


def pdf_bytes() -> bytes:
    output = BytesIO()
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=100)
    writer.write(output)
    return output.getvalue()


def upload_resume(client: TestClient, token: str) -> dict:
    response = client.post(
        "/api/v1/resumes",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("resume.pdf", pdf_bytes(), "application/pdf")},
    )
    assert response.status_code == 201
    return response.json()


def test_resume_analysis_uses_mock_saves_report_and_enforces_report_ownership(
    auth_client: TestClient,
    monkeypatch,
    tmp_path,
) -> None:
    monkeypatch.setattr(resume_storage, "LOCAL_STORAGE_ROOT", tmp_path)
    account = register_user(auth_client, "ai-resume-owner@example.com")
    token = account["access_token"]
    resume = upload_resume(auth_client, token)
    with db_session.SessionLocal() as db:
        stored_resume = db.scalar(select(Resume).where(Resume.id == resume["id"]))
        assert stored_resume is not None
        stored_resume.extracted_text = "Built a REST API using Python and FastAPI for three years."
        db.commit()

    headers = {"Authorization": f"Bearer {token}"}
    response = auth_client.post(
        "/api/v1/ai/analyze-resume",
        data={"resume_id": str(resume["id"]), "target_role": "Software Engineer"},
        headers=headers,
    )
    assert response.status_code == 201
    report = response.json()
    assert report["report_type"] == "resume_analysis"
    assert report["resume_id"] == resume["id"]
    assert report["content"]["provider"] == "development_mock"
    assert "Python" in report["content"]["technical_skills"]
    assert "not a hiring guarantee" in report["feedback"]

    listing = auth_client.get("/api/v1/ai/reports", headers=headers)
    assert [item["id"] for item in listing.json()["items"]] == [report["id"]]
    assert auth_client.get(f"/api/v1/ai/reports/{report['id']}", headers=headers).status_code == 200

    other_token = register_user(auth_client, "ai-resume-other@example.com")["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}
    assert auth_client.get("/api/v1/ai/reports", headers=other_headers).json()["items"] == []
    assert auth_client.get(
        f"/api/v1/ai/reports/{report['id']}",
        headers=other_headers,
    ).status_code == 404


def test_resume_analyzer_accepts_inline_pdf(auth_client: TestClient, monkeypatch) -> None:
    token = register_user(auth_client, "ai-inline@example.com")["access_token"]
    monkeypatch.setattr(
        "app.api.routes.ai.extract_resume_text",
        lambda _name, _content: "Designed PostgreSQL schemas and implemented APIs.",
    )
    response = auth_client.post(
        "/api/v1/ai/analyze-resume",
        headers={"Authorization": f"Bearer {token}"},
        data={"target_role": "Backend Engineer"},
        files={"file": ("inline.pdf", pdf_bytes(), "application/pdf")},
    )
    assert response.status_code == 201
    assert response.json()["resume_id"] is None
    assert response.json()["content"]["provider"] == "development_mock"


def test_malformed_provider_output_is_rejected(monkeypatch: pytest.MonkeyPatch) -> None:
    class FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, _type, _value, _traceback):
            return None

        def read(self) -> bytes:
            return json.dumps(
                {"choices": [{"message": {"content": '{"extracted_skills": []}'}}]}
            ).encode()

    settings = get_settings()
    monkeypatch.setattr(settings, "llm_api_key", SecretStr("test-provider-key"))
    monkeypatch.setattr(ai_service, "urlopen", lambda *_args, **_kwargs: FakeResponse())
    with pytest.raises(AIServiceError, match="malformed structured analysis"):
        analyze_resume("Resume text", "Software Engineer")


def test_production_requires_configured_llm_key(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = get_settings()
    monkeypatch.setattr(settings, "llm_api_key", None)
    monkeypatch.setattr(settings, "app_env", "production")
    with pytest.raises(AIServiceError, match="LLM_API_KEY") as error:
        analyze_resume("Resume text", "Software Engineer")
    assert error.value.status_code == 503
