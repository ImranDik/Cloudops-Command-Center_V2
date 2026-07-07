from flask import Flask

from .config import Config
from .extensions import db
from .logging_config import configure_logging
from .routes import register_routes
from .extensions import db, migrate
from .models import User

def create_app():
    configure_logging()

    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = Config.DATABASE_URL
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)
    migrate.init_app(app, db)

    register_routes(app)

    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=Config.PORT,
        debug=True
    )