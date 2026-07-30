from functools import wraps

from flask import jsonify
from flask_jwt_extended import get_jwt

ADMIN_ROLES = {"admin", "engineer"}


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        claims = get_jwt()

        if claims.get("role") not in ADMIN_ROLES:
            return jsonify({
                "error": "Admin or engineer access required"
            }), 403

        return fn(*args, **kwargs)

    return wrapper


def roles_required(*allowed_roles):
    allowed = set(allowed_roles)

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            claims = get_jwt()
            if claims.get("role") not in allowed:
                return jsonify({
                    "error": (
                        "Insufficient permissions. Required role: "
                        + ", ".join(sorted(allowed))
                    )
                }), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator
