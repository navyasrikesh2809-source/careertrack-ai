from io import BytesIO

from fastapi.testclient import TestClient
from pypdf import PdfWriter

from app.services import resume_storage


def register_user(client: TestClient, email: str) -> dict:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "SecurePassword123!",
            "full_name": "Resume Tester",
        },
    )
    assert response.status_code == 201
    return response.json()


def make_pdf() -> bytes:
    buffer = BytesIO()
    writer = PdfWriter()
    writer.add_blank_page(width=300, height=200)
    writer.write(buffer)
    return buffer.getvalue()


def upload(client: TestClient, token: str, *, name: str = "resume.pdf", content: bytes | None = None):
    return client.post(
        "/api/v1/resumes",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": (name, content if content is not None else make_pdf(), "application/pdf")},
    )


def test_upload_download_primary_and_delete_resume(auth_client: TestClient, monkeypatch, tmp_path) -> None:
    monkeypatch.setattr(resume_storage, "LOCAL_STORAGE_ROOT", tmp_path)
    token = register_user(auth_client, "resume-owner@example.com")["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    first = upload(auth_client, token)
    second = upload(auth_client, token, name="updated.pdf")
    assert first.status_code == 201
    assert first.json()["file_name"] == "resume.pdf"
    assert first.json()["file_size"] == len(make_pdf())
    assert first.json()["extracted_text"] == ""
    assert second.status_code == 201

    primary = auth_client.patch(f"/api/v1/resumes/{second.json()['id']}/primary", headers=headers)
    assert primary.status_code == 200
    assert primary.json()["is_primary"] is True
    listing = auth_client.get("/api/v1/resumes", headers=headers).json()["items"]
    assert sum(item["is_primary"] for item in listing) == 1
    assert next(item for item in listing if item["id"] == first.json()["id"])["is_primary"] is False

    downloaded = auth_client.get(
        f"/api/v1/resumes/{first.json()['id']}/download",
        headers=headers,
    )
    assert downloaded.status_code == 200
    assert downloaded.content == make_pdf()
    assert downloaded.headers["content-type"] == "application/pdf"
    assert "attachment" in downloaded.headers["content-disposition"]
    assert downloaded.headers["cache-control"] == "no-store"

    assert len(list(tmp_path.rglob("*.pdf"))) == 2
    deleted = auth_client.delete(f"/api/v1/resumes/{first.json()['id']}", headers=headers)
    assert deleted.status_code == 204
    assert len(list(tmp_path.rglob("*.pdf"))) == 1
    assert auth_client.get(f"/api/v1/resumes/{first.json()['id']}", headers=headers).status_code == 404


def test_rejects_non_pdf_and_oversized_uploads(auth_client: TestClient, monkeypatch, tmp_path) -> None:
    monkeypatch.setattr(resume_storage, "LOCAL_STORAGE_ROOT", tmp_path)
    token = register_user(auth_client, "resume-validation@example.com")["access_token"]

    spoofed = upload(auth_client, token, content=b"not a PDF")
    assert spoofed.status_code == 415
    unreadable = upload(auth_client, token, content=b"%PDF-this is not a valid document")
    assert unreadable.status_code == 422
    oversized = upload(auth_client, token, content=b"%PDF-" + b"x" * (5 * 1024 * 1024))
    assert oversized.status_code == 413
    wrong_extension = upload(auth_client, token, name="resume.docx")
    assert wrong_extension.status_code == 415
    assert list(tmp_path.rglob("*")) == []


def test_resume_resources_are_private_to_the_owner(auth_client: TestClient, monkeypatch, tmp_path) -> None:
    monkeypatch.setattr(resume_storage, "LOCAL_STORAGE_ROOT", tmp_path)
    owner_token = register_user(auth_client, "resume-a@example.com")["access_token"]
    other_token = register_user(auth_client, "resume-b@example.com")["access_token"]
    created = upload(auth_client, owner_token)
    resume_id = created.json()["id"]
    other_headers = {"Authorization": f"Bearer {other_token}"}

    assert auth_client.get("/api/v1/resumes", headers=other_headers).json()["items"] == []
    assert auth_client.get(f"/api/v1/resumes/{resume_id}", headers=other_headers).status_code == 404
    assert auth_client.get(
        f"/api/v1/resumes/{resume_id}/download",
        headers=other_headers,
    ).status_code == 404
    assert auth_client.patch(
        f"/api/v1/resumes/{resume_id}/primary",
        headers=other_headers,
    ).status_code == 404
    assert auth_client.delete(
        f"/api/v1/resumes/{resume_id}",
        headers=other_headers,
    ).status_code == 404
    assert len(list(tmp_path.rglob("*.pdf"))) == 1
