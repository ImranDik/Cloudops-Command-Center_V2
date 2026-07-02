from datetime import datetime, timezone
from flask import jsonify

from .config import Config


def register_routes(app):
    @app.get("/")
    def home():
        return jsonify({
            "message": "CloudOps Command Center API"
        }), 200

    @app.get("/healthcheck")
    def healthcheck():
        return jsonify({
            "status": "healthy",
            "environment": Config.ENVIRONMENT,
            "version": Config.APP_VERSION,
            "commitId": Config.COMMIT_ID,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }), 200

    @app.get("/pingdom")
    def pingdom():
        return "", 200

    @app.get("/info")
    def info():
        return jsonify({
            "application": Config.APP_NAME,
            "environment": Config.ENVIRONMENT,
            "version": Config.APP_VERSION
        }), 200

    @app.get("/deployment")
    def deployment():
        return jsonify({
            "commitId": Config.COMMIT_ID,
            "version": Config.APP_VERSION
        }), 200