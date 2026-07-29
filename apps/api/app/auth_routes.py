from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token

from .services.auth_service import authenticate_user
from .services.user_service import VALID_USER_ROLES, create_user_record

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/login")
def login():
    data = request.get_json() or {}

    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({
            "error": "Username and password are required"
        }), 400

    user = authenticate_user(username, password)

    if user is None:
        return jsonify({
            "error": "Invalid username or password"
        }), 401

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "username": user.username,
            "role": user.role
        }
    )

    return jsonify({
        "access_token": access_token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role
        }
    }), 200

@auth_bp.post("/signup")
def signup():
    data = request.get_json() or {}

    username = data.get("username", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    role = str(data.get("role", "user")).strip().lower()

    if not username or not email or not password:
        return jsonify({
            "error": "Username, email and password are required"
        }), 400

    if role not in VALID_USER_ROLES:
        return jsonify({
            "error": "Choose a valid demo role: user, admin, viewer, or engineer"
        }), 400

    user, error = create_user_record(
        username=username,
        email=email,
        password=password,
        role=role
    )

    if error:
        return jsonify({
            "error": error
        }), 400 if error.startswith("Password") or "passphrase" in error else 409

    return jsonify({
        "message": "Account created successfully",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role
        }
    }), 201
