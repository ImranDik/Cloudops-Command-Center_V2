from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from .decorators.roles import admin_required
from .services.user_service import create_user_record, get_all_users

users_bp = Blueprint("users", __name__)


@users_bp.get("/users")
def list_users():
    users = get_all_users()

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
@jwt_required()
@admin_required
def create_user():
    data = request.get_json() or {}

    required_fields = ["username", "email", "password"]

    missing_fields = [
        field for field in required_fields
        if not data.get(field)
    ]

    if missing_fields:
        return jsonify({
            "error": "Missing required fields",
            "missing_fields": missing_fields
        }), 400

    user, error = create_user_record(
        username=data["username"],
        email=data["email"],
        password=data["password"],
        role=data.get("role", "viewer")
    )

    if error:
        return jsonify({
            "error": error
        }), 409

    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role
    }), 201