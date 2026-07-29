from uuid import uuid4

from app.extensions import db
from app.main import app
from app.models import User
from app.services.user_service import create_user_record


def test_admin_created_user_can_login():
    suffix = uuid4().hex[:10]
    username = f"test_{suffix}"
    email = f"{username}@example.com"
    password = f"Cloud meadow {suffix} sunrise"

    try:
        with app.app_context():
            user, error = create_user_record(
                username=username,
                email=email,
                password=password,
                role="viewer",
            )
            assert error is None
            assert user is not None

        response = app.test_client().post(
            "/login",
            json={"username": username, "password": password},
        )

        assert response.status_code == 200
        body = response.get_json()
        assert body["user"]["username"] == username
        assert body["access_token"]
    finally:
        with app.app_context():
            User.query.filter_by(username=username).delete()
            db.session.commit()


def test_signup_rejects_weak_password():
    suffix = uuid4().hex[:10]
    username = f"weak_{suffix}"

    response = app.test_client().post(
        "/signup",
        json={
            "username": username,
            "email": f"{username}@example.com",
            "password": "Password1!",
        },
    )

    assert response.status_code == 400
    assert "at least 15 characters" in response.get_json()["error"]

    with app.app_context():
        assert User.query.filter_by(username=username).first() is None
