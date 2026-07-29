from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from .decorators.roles import admin_required, roles_required
from .services.user_service import (
    create_user_record,
    get_all_users,
    get_user_by_id,
    update_user,
    delete_user,
)

users_bp = Blueprint("users", __name__)

@users_bp.delete("/users/<int:user_id>")
@jwt_required()
@admin_required
def delete_user_endpoint(user_id):
    error = delete_user(user_id)

    if error:
        return jsonify({
            "error": error
        }), 400 if error.startswith("Password") or "passphrase" in error else 404

    return jsonify({
        "message": "User deleted successfully"
    }), 200

@users_bp.put("/users/<int:user_id>")
@jwt_required()
@admin_required
def update_user_endpoint(user_id):
    data = request.get_json() or {}

    user, error = update_user(user_id, data)

    if error:
        return jsonify({
            "error": error
        }), 404

    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role
    }), 200

@users_bp.get("/me")
@jwt_required()
def get_current_user():
    user_id = get_jwt_identity()
    user = get_user_by_id(user_id)

    if user is None:
        return jsonify({
            "error": "User not found"
        }), 404

    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role
    }), 200

@users_bp.get("/users/<int:user_id>")
@jwt_required()
@roles_required("admin", "engineer", "user")
def get_user(user_id):
    user = get_user_by_id(user_id)

    if user is None:
        return jsonify({
            "error": "User not found"
        }), 404

    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "created_at": user.created_at.isoformat()
    }), 200

@users_bp.get("/users")
@jwt_required()
@roles_required("admin", "engineer", "user")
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
        }), 400 if error.startswith("Password") or "passphrase" in error else 409

    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role
    }), 201
