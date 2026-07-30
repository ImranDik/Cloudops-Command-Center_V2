from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from werkzeug.security import generate_password_hash

from ..extensions import db
from ..models import User
from .password_policy import validate_password

VALID_USER_ROLES = {"user", "admin", "viewer", "engineer"}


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
    role = str(role).strip().lower()
    if role not in VALID_USER_ROLES:
        return None, "Invalid role. Choose user, admin, viewer, or engineer"

    normalized_password, password_error = validate_password(
        password,
        username,
        email,
    )
    if password_error:
        return None, password_error

    existing_user = user_exists(username, email)

    if existing_user:
        return None, "User already exists"

    user = User(
        username=username,
        email=email,
        password_hash=generate_password_hash(normalized_password),
        role=role
    )

    try:
        db.session.add(user)
        db.session.commit()
        return user, None
    except IntegrityError:
        db.session.rollback()
        return None, "User already exists"
    
def update_user(user_id, data):
    user = get_user_by_id(user_id)

    if user is None:
        return None, "User not found"

    if "username" in data:
        user.username = data["username"]

    if "email" in data:
        user.email = data["email"]

    if "role" in data:
        role = str(data["role"]).strip().lower()
        if role not in VALID_USER_ROLES:
            return None, "Invalid role. Choose user, admin, viewer, or engineer"
        user.role = role

    if "password" in data:
        normalized_password, password_error = validate_password(
            data["password"],
            data.get("username", user.username),
            data.get("email", user.email),
        )
        if password_error:
            return None, password_error
        user.password_hash = generate_password_hash(normalized_password)

    db.session.commit()

    return user, None

def delete_user(user_id):
    user = get_user_by_id(user_id)

    if user is None:
        return "User not found"

    db.session.delete(user)
    db.session.commit()

    return None

def get_user_by_id(user_id):
    return User.query.get(user_id)
