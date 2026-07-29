from flask import Flask
import logging

from .config import Config
from .extensions import db, migrate, jwt
from .logging_config import configure_logging
from .models import Ticket, User
from .routes import register_routes
from .user_routes import users_bp
from .auth_routes import auth_bp
from .dashboard_routes import dashboard_bp
from .ticket_routes import tickets_bp
from .services.bootstrap import bootstrap_local_data
from flask_cors import CORS

def create_app():
    configure_logging()

    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = Config.DATABASE_URL
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = Config.JWT_SECRET_KEY
    app.config["JWT_TOKEN_LOCATION"] = ["headers"]

    logging.getLogger(__name__).info(
        "Database configuration loaded for environment %s",
        Config.ENVIRONMENT,
    )
    CORS(app, origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ])
    
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    register_routes(app)
    app.register_blueprint(users_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(tickets_bp)
    bootstrap_local_data(app)
    
    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=Config.PORT,
        debug=True
    )
