from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from werkzeug.security import generate_password_hash

from ..extensions import db
from ..models import User


def get_all_users():
    return User.query.all()


def user_exists(username, email):
    return User.query.filter(
        or_(
            User.username == username,
            User.email == email
        )
    ).first()


def create_user_record(username, email, password, role="viewer"):
    existing_user = user_exists(username, email)

    if existing_user:
        return None, "User already exists"

    user = User(
        username=username,
        email=email,
        password_hash=generate_password_hash(password),
        role=role
    )

    try:
        db.session.add(user)
        db.session.commit()
        return user, None
    except IntegrityError:
        db.session.rollback()
        return None, "User already exists"
    
def get_user_by_id(user_id):
    return User.query.get(user_id)