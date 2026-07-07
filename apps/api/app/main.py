from flask import Flask

from .config import Config
from .extensions import db, migrate, jwt
from .logging_config import configure_logging
from .models import User
from .routes import register_routes
from .user_routes import users_bp
from .auth_routes import auth_bp


def create_app():
    configure_logging()

    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = Config.DATABASE_URL
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = Config.JWT_SECRET_KEY
    app.config["JWT_TOKEN_LOCATION"] = ["headers"]
    
    
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    register_routes(app)
    app.register_blueprint(users_bp)
    app.register_blueprint(auth_bp)
    
    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=Config.PORT,
        debug=True
    )