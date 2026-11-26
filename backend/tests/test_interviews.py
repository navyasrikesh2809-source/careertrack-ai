from io import BytesIO

from fastapi.testclient import TestClient
from pypdf import PdfWriter


def register_user(client: TestClient, email: str) -> dict:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "SecurePassword123!",
            "full_name": "Interview Tester",
        },
    )
    assert response.status_code == 201
    return response.json()


def test_generate_save_and_list_questions_with_user_isolation(auth_client: TestClient) -> None:
    account = register_user(auth_client, "interview-owner@example.com")
    token = account["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    generated = auth_client.post(
        "/api/v1/ai/generate-interview-questions",
        headers=headers,
        json={
            "target_role": "Backend Engineer",
            "experience_level": "Mid-level",
            "category": "FastAPI",
            "count": 3,
        },
    )
    assert generated.status_code == 200
    body = generated.json()
    assert len(body["questions"]) == 3
    assert body["provider"] == "development_mock"
    assert body["questions"][0]["question"]
    assert body["questions"][0]["suggested_answer"]
    assert body["questions"][0]["explanation"]

    saved = auth_client.post(
        "/api/v1/interviews/questions",
        headers=headers,
        json={
            "category": "FastAPI",
            "experience_level": "Mid-level",
            **body["questions"][0],
        },
    )
    assert saved.status_code == 201
    assert saved.json()["is_saved"] is True
    assert len(auth_client.get("/api/v1/interviews/questions", headers=headers).json()["items"]) == 1

    other_token = register_user(auth_client, "interview-other@example.com")["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}
    assert auth_client.get("/api/v1/interviews/questions", headers=other_headers).json()["items"] == []

    invalid_count = auth_client.post(
        "/api/v1/ai/generate-interview-questions",
        headers=headers,
        json={
            "target_role": "Backend Engineer",
            "experience_level": "Mid-level",
            "category": "FastAPI",
            "count": 11,
        },
    )
    assert invalid_count.status_code == 422


def test_completed_practice_sessions_are_scoped_to_the_current_user(
    auth_client: TestClient,
) -> None:
    token = register_user(auth_client, "practice-owner@example.com")["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    created = auth_client.post(
        "/api/v1/interviews/sessions",
        headers=headers,
        json={
            "role": "Data Engineer",
            "category": "SQL",
            "score": 87.5,
            "is_completed": True,
        },
    )
    assert created.status_code == 201
    session = created.json()
    assert session["is_completed"] is True
    assert session["score"] == 87.5
    assert session["completed_at"] is not None
    assert len(auth_client.get("/api/v1/interviews/sessions", headers=headers).json()["items"]) == 1

    other_token = register_user(auth_client, "practice-other@example.com")["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}
    assert auth_client.get("/api/v1/interviews/sessions", headers=other_headers).json()["items"] == []


def test_job_analysis_separates_verbatim_requirements_from_mock_suggestions(
    auth_client: TestClient,
) -> None:
    token = register_user(auth_client, "job-analyzer@example.com")["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    job_description = (
        "Backend Engineer\n"
        "- Required: 3 years of Python experience.\n"
        "- Must have PostgreSQL database design skills.\n"
        "- Preferred experience with Docker."
    )
    response = auth_client.post(
        "/api/v1/ai/analyze-job",
        headers=headers,
        data={"job_description": job_description},
    )
    assert response.status_code == 201
    report = response.json()
    analysis = report["content"]
    assert report["report_type"] == "job_analysis"
    assert analysis["provider"] == "development_mock"
    assert "Required: 3 years of Python experience." in analysis["verified_requirements"]
    assert all(requirement in job_description for requirement in analysis["verified_requirements"])
    assert analysis["ai_skill_gap_suggestions"]
    assert report["id"] > 0


def test_job_analyzer_cannot_read_another_users_resume(auth_client: TestClient) -> None:
    owner_token = register_user(auth_client, "job-resume-owner@example.com")["access_token"]
    other_token = register_user(auth_client, "job-resume-other@example.com")["access_token"]
    output = BytesIO()
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=100)
    writer.write(output)
    created = auth_client.post(
        "/api/v1/resumes",
        headers={"Authorization": f"Bearer {owner_token}"},
        files={"file": ("resume.pdf", output.getvalue(), "application/pdf")},
    )
    assert created.status_code == 201
    response = auth_client.post(
        "/api/v1/ai/analyze-job",
        headers={"Authorization": f"Bearer {other_token}"},
        data={
            "job_description": "Required: experience building backend software.",
            "resume_id": str(created.json()["id"]),
        },
    )
    assert response.status_code == 404
