from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def register_user(client: TestClient, email: str) -> str:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "SecurePassword123!",
            "full_name": "Dashboard Tester",
        },
    )
    assert response.status_code == 201
    return response.json()["access_token"]


def add_application(
    client: TestClient,
    token: str,
    *,
    title: str,
    status: str,
    interview_at: str | None = None,
) -> dict:
    now = datetime.now(timezone.utc)
    response = client.post(
        "/api/v1/applications",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "job_title": title,
            "company_name": f"{title} Company",
            "status": status,
            "application_date": now.isoformat(),
            "interview_at": interview_at,
        },
    )
    assert response.status_code == 201
    return response.json()


def test_dashboard_aggregates_real_user_scoped_application_metrics(
    auth_client: TestClient,
) -> None:
    token = register_user(auth_client, "dashboard-owner@example.com")
    other_token = register_user(auth_client, "dashboard-other@example.com")
    next_week = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    add_application(auth_client, token, title="Wishlist", status="Wishlist")
    add_application(auth_client, token, title="Applied One", status="Applied")
    add_application(auth_client, token, title="Applied Two", status="Applied")
    add_application(auth_client, token, title="Interview", status="Interview", interview_at=next_week)
    add_application(auth_client, token, title="Offer", status="Selected", interview_at=next_week)
    add_application(auth_client, other_token, title="Other User", status="Selected")

    response = auth_client.get(
        "/api/v1/dashboard/statistics",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    stats = response.json()
    assert stats["total_applications"] == 5
    assert stats["submitted"] == 4
    assert stats["interviews_scheduled"] == 2
    assert stats["offers"] == 1
    assert stats["rejected"] == 0
    assert stats["success_rate"] == 25.0
    assert stats["conversion_rate"] == 50.0
    assert sum(item["count"] for item in stats["status_breakdown"]) == 5
    assert len(stats["monthly_trends"]) == 6
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    month = next(item for item in stats["monthly_trends"] if item["month"] == current_month)
    assert month == {"month": current_month, "applications": 5, "interviews": 2, "offers": 1}
    activity_month = next(item for item in stats["activity_trends"] if item["month"] == current_month)
    assert activity_month["applications"] == 5

    activity = auth_client.get(
        "/api/v1/dashboard/activity",
        headers={"Authorization": f"Bearer {token}"},
    ).json()
    assert len(activity["upcoming_interviews"]) == 2
    assert any(item["title"] == "Application: Offer" for item in activity["recent_activities"])
    other_stats = auth_client.get(
        "/api/v1/dashboard/statistics",
        headers={"Authorization": f"Bearer {other_token}"},
    ).json()
    assert other_stats["total_applications"] == 1
