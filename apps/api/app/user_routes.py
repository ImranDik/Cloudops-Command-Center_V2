from flask import Blueprint, jsonify, request
from werkzeug.security import generate_password_hash

from .extensions import db
from .models import User

users_bp = Blueprint("users", __name__)


@users_bp.get("/users")
def list_users():
    users = User.query.all()

    return jsonify([
        {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "created_at": user.created_at.isoformat()
        }
        for user in users
    ]), 200


@users_bp.post("/users")
def create_user():
    data = request.get_json()

    user = User(
        username=data["username"],
        email=data["email"],
        password_hash=generate_password_hash(data["password"]),
        role=data.get("role", "viewer")
    )

    db.session.add(user)
    db.session.commit()

    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role
    }), 201