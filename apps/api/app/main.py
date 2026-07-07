from flask import Flask

from .config import Config
from .extensions import db, migrate
from .logging_config import configure_logging
from .models import User
from .routes import register_routes
from .user_routes import users_bp


def create_app():
    configure_logging()

    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = Config.DATABASE_URL
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)
    migrate.init_app(app, db)

    register_routes(app)

    app.register_blueprint(users_bp)

    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=Config.PORT,
        debug=True
    )