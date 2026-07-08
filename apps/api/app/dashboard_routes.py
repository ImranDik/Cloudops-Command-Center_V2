from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required

dashboard_bp = Blueprint("dashboard", __name__)

@dashboard_bp.get("/dashboard")
@jwt_required()
def get_dashboard():
    return jsonify({
        "apiHealth": "healthy",
        "databaseHealth": "healthy",
        "totalUsers": 4,
        "totalDeployments": 12,
        "openIncidents": 2,
        "recentActivity": [
            "Admin logged in",
            "Deployment completed",
            "Incident created",
            "User role updated"
        ]
    }), 200
