from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def register_user(client: TestClient, email: str) -> str:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "SecurePassword123!",
            "full_name": "Notification Tester",
        },
    )
    assert response.status_code == 201
    return response.json()["access_token"]


def test_notifications_can_be_marked_read_and_are_user_scoped(auth_client: TestClient) -> None:
    token = register_user(auth_client, "notification-owner@example.com")
    other_token = register_user(auth_client, "notification-other@example.com")
    created = auth_client.post(
        "/api/v1/applications",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "job_title": "Scheduled Interview",
            "company_name": "Northstar",
            "status": "Interview",
            "application_date": datetime.now(timezone.utc).isoformat(),
            "interview_at": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
        },
    )
    assert created.status_code == 201

    headers = {"Authorization": f"Bearer {token}"}
    listing = auth_client.get("/api/v1/notifications", headers=headers)
    assert listing.status_code == 200
    assert listing.json()["unread_count"] == 2
    first_id = listing.json()["items"][0]["id"]

    other_headers = {"Authorization": f"Bearer {other_token}"}
    assert auth_client.get("/api/v1/notifications", headers=other_headers).json()["items"] == []
    assert auth_client.patch(
        f"/api/v1/notifications/{first_id}/read",
        headers=other_headers,
    ).status_code == 404

    marked = auth_client.patch(f"/api/v1/notifications/{first_id}/read", headers=headers)
    assert marked.status_code == 200
    assert marked.json()["is_read"] is True
    all_read = auth_client.patch("/api/v1/notifications/read-all", headers=headers)
    assert all_read.status_code == 200
    assert all_read.json()["updated_count"] == 1
    final_list = auth_client.get("/api/v1/notifications", headers=headers).json()
    assert final_list["unread_count"] == 0
    assert all(item["is_read"] for item in final_list["items"])
