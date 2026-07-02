from flask import Flask, request

from .config import Config
from .logging_config import configure_logging
from .routes import register_routes


def create_app():
    configure_logging()

    app = Flask(__name__)
    register_routes(app)

    @app.after_request
    def log_request(response):
        app.logger.info(
            "%s %s %s",
            request.method,
            request.path,
            response.status_code
        )
        return response

    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=Config.PORT,
        debug=True
    )