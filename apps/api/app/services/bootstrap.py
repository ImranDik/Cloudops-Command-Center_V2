from sqlalchemy import or_
from werkzeug.security import generate_password_hash

from ..config import Config
from ..extensions import db
from ..models import User


def bootstrap_local_data(app):
    if not should_bootstrap_local_database():
        return

    with app.app_context():
        db.create_all()
        seed_local_admins()


def should_bootstrap_local_database():
    return (
        Config.ENVIRONMENT == "local"
        and Config.LOCAL_BOOTSTRAP_DATABASE
        and Config.DATABASE_URL.startswith("sqlite")
    )


def seed_local_admins():
    seed_users = [
        {
            "username": "admin",
            "email": "admin@cloudops.local",
            "password": Config.LOCAL_ADMIN_PASSWORD,
            "role": "admin",
        },
        {
            "username": "Admin1",
            "email": "admin1@cloudops.local",
            "password": Config.LOCAL_ADMIN_PASSWORD,
            "role": "admin",
        },
    ]

    for seed_user in seed_users:
        existing_user = User.query.filter(
            or_(
                User.username == seed_user["username"],
                User.email == seed_user["email"],
            )
        ).first()

        if existing_user:
            continue

        db.session.add(
            User(
                username=seed_user["username"],
                email=seed_user["email"],
                password_hash=generate_password_hash(seed_user["password"]),
                role=seed_user["role"],
            )
        )

    db.session.commit()
