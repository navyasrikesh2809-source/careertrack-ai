from fastapi.testclient import TestClient
from sqlalchemy import select

import app.db.session as db_session
from app.models import Notification

def register_user(client: TestClient, email: str) -> dict:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "SecurePassword123!",
            "full_name": "Application Tester",
        },
    )
    assert response.status_code == 201
    return response.json()


def add_application(
    client: TestClient,
    token: str,
    *,
    job_title: str,
    company_name: str,
    status: str = "Wishlist",
    application_date: str = "2026-01-15T12:00:00Z",
) -> dict:
    response = client.post(
        "/api/v1/applications",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "job_title": job_title,
            "company_name": company_name,
            "status": status,
            "application_date": application_date,
        },
    )
    assert response.status_code == 201
    return response.json()


def test_application_crud_and_automatic_notifications(auth_client: TestClient) -> None:
    account = register_user(auth_client, "applications@example.com")
    token = account["access_token"]
    user_id = account["user"]["id"]
    application = add_application(
        auth_client,
        token,
        job_title="Backend Engineer",
        company_name="Northstar",
    )
    headers = {"Authorization": f"Bearer {token}"}

    updated = auth_client.put(
        f"/api/v1/applications/{application['id']}",
        headers=headers,
        json={
            "status": "Interview",
            "interview_at": "2026-04-15T14:00:00Z",
            "notes": "Technical round",
        },
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "Interview"
    assert updated.json()["notes"] == "Technical round"

    with db_session.SessionLocal() as db:
        notifications = db.scalars(
            select(Notification).where(Notification.user_id == user_id)
        ).all()
    assert {notification.type for notification in notifications} == {
        "application_status",
        "application_interview",
    }

    detail = auth_client.get(f"/api/v1/applications/{application['id']}", headers=headers)
    assert detail.status_code == 200
    assert detail.json()["company_name"] == "Northstar"

    deleted = auth_client.delete(f"/api/v1/applications/{application['id']}", headers=headers)
    assert deleted.status_code == 204
    assert auth_client.get(f"/api/v1/applications/{application['id']}", headers=headers).status_code == 404


def test_application_search_status_filter_sort_and_pagination(
    auth_client: TestClient,
) -> None:
    token = register_user(auth_client, "filters@example.com")["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    add_application(
        auth_client,
        token,
        job_title="Junior Python Developer",
        company_name="Acme",
        status="Applied",
        application_date="2026-01-01T10:00:00Z",
    )
    add_application(
        auth_client,
        token,
        job_title="Senior Frontend Engineer",
        company_name="Northstar",
        status="Interview",
        application_date="2026-03-01T10:00:00Z",
    )
    add_application(
        auth_client,
        token,
        job_title="Python Platform Engineer",
        company_name="Globex",
        status="Wishlist",
        application_date="2026-02-01T10:00:00Z",
    )

    response = auth_client.get(
        "/api/v1/applications",
        params={"search": "python", "status": "Applied", "sort_order": "asc"},
        headers=headers,
    )
    body = response.json()
    assert response.status_code == 200
    assert body["total"] == 1
    assert body["items"][0]["company_name"] == "Acme"

    page = auth_client.get(
        "/api/v1/applications",
        params={"page": 1, "page_size": 2, "sort_order": "asc"},
        headers=headers,
    ).json()
    assert page["total"] == 3
    assert page["pages"] == 2
    assert len(page["items"]) == 2
    assert page["items"][0]["application_date"] < page["items"][1]["application_date"]


def test_application_records_are_isolated_between_users(auth_client: TestClient) -> None:
    user_a = register_user(auth_client, "owner-a@example.com")["access_token"]
    user_b = register_user(auth_client, "owner-b@example.com")["access_token"]
    private_application = add_application(
        auth_client,
        user_a,
        job_title="Private Role",
        company_name="Private Company",
    )
    user_b_headers = {"Authorization": f"Bearer {user_b}"}

    assert auth_client.get("/api/v1/applications", headers=user_b_headers).json()["total"] == 0
    assert (
        auth_client.get(
            f"/api/v1/applications/{private_application['id']}",
            headers=user_b_headers,
        ).status_code
        == 404
    )
    assert (
        auth_client.put(
            f"/api/v1/applications/{private_application['id']}",
            headers=user_b_headers,
            json={"status": "Rejected"},
        ).status_code
        == 404
    )
    assert (
        auth_client.delete(
            f"/api/v1/applications/{private_application['id']}",
            headers=user_b_headers,
        ).status_code
        == 404
    )
