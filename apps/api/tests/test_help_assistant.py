from uuid import uuid4

from app.config import Config
from app.extensions import db
from app.main import app
from app.models import User
from app.services.user_service import create_user_record


def _authenticated_client():
    suffix = uuid4().hex[:10]
    username = f"guide_{suffix}"
    password = f"CloudOps guide {suffix} secure passphrase"

    with app.app_context():
        user, error = create_user_record(
            username=username,
            email=f"{username}@example.com",
            password=password,
            role="viewer",
        )
        assert error is None
        assert user is not None

    client = app.test_client()
    login_response = client.post(
        "/login",
        json={"username": username, "password": password},
    )
    assert login_response.status_code == 200
    token = login_response.get_json()["access_token"]
    return client, {"Authorization": f"Bearer {token}"}, username


def _delete_test_user(username):
    with app.app_context():
        user = User.query.filter_by(username=username).first()
        if user is not None:
            db.session.delete(user)
            db.session.commit()


def test_assistant_requires_authentication():
    response = app.test_client().post(
        "/assistant/chat",
        json={"message": "How do I start the dashboard?"},
    )
    assert response.status_code == 401


def test_assistant_local_mode_returns_grounded_help(monkeypatch):
    client, headers, username = _authenticated_client()
    monkeypatch.setattr(Config, "OPENAI_API_KEY", "")

    try:
        response = client.post(
            "/assistant/chat",
            headers=headers,
            json={
                "message": "The deployed dashboard cannot reach the API.",
                "history": [],
                "pageContext": "/dashboard",
            },
        )

        assert response.status_code == 200
        data = response.get_json()
        assert data["mode"] == "local"
        assert data["model"] is None
        assert data["requestId"]
        assert "CloudFront" in data["answer"]
        assert data["sources"][0]["id"] == "api-unreachable"
        assert len(data["suggestions"]) > 0
    finally:
        _delete_test_user(username)


def test_assistant_rejects_invalid_and_oversized_messages():
    client, headers, username = _authenticated_client()

    try:
        empty_response = client.post(
            "/assistant/chat",
            headers=headers,
            json={"message": "  "},
        )
        oversized_response = client.post(
            "/assistant/chat",
            headers=headers,
            json={"message": "x" * 2001},
        )

        assert empty_response.status_code == 400
        assert oversized_response.status_code == 400
    finally:
        _delete_test_user(username)


def test_assistant_status_reports_local_mode(monkeypatch):
    client, headers, username = _authenticated_client()
    monkeypatch.setattr(Config, "OPENAI_API_KEY", "")

    try:
        response = client.get("/assistant/status", headers=headers)
        assert response.status_code == 200
        assert response.get_json() == {
            "message": "Verified local CloudOps knowledge is ready.",
            "mode": "local",
            "model": None,
            "remoteConfigured": False,
        }
    finally:
        _delete_test_user(username)
