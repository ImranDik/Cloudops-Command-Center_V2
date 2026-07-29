import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy.engine import URL

load_dotenv()

# Always resolve the local SQLite database from apps/api/instance.
# This avoids creating different databases based on the current working directory.
API_ROOT = Path(__file__).resolve().parents[1]
INSTANCE_DIR = API_ROOT / "instance"
INSTANCE_DIR.mkdir(parents=True, exist_ok=True)
DEFAULT_DATABASE_PATH = (INSTANCE_DIR / "cloudops-local.db").resolve()


def build_database_url():
    """Build the database URL from ECS-injected component settings."""
    explicit_database_url = os.getenv("DATABASE_URL")
    if explicit_database_url:
        return explicit_database_url

    database_settings = {
        "host": os.getenv("DB_HOST"),
        "name": os.getenv("DB_NAME"),
        "username": os.getenv("DB_USERNAME"),
        "password": os.getenv("DB_PASSWORD"),
    }

    if any(database_settings.values()):
        missing_settings = [
            setting_name
            for setting_name, setting_value in database_settings.items()
            if not setting_value
        ]
        if missing_settings:
            missing_list = ", ".join(
                f"DB_{setting_name.upper()}" for setting_name in missing_settings
            )
            raise RuntimeError(
                f"Incomplete database configuration; missing {missing_list}"
            )

        try:
            database_port = int(os.getenv("DB_PORT", "5432"))
        except ValueError as error:
            raise RuntimeError("DB_PORT must be an integer") from error

        ssl_mode = os.getenv("DB_SSLMODE", "require")
        return URL.create(
            drivername="postgresql+psycopg",
            username=database_settings["username"],
            password=database_settings["password"],
            host=database_settings["host"],
            port=database_port,
            database=database_settings["name"],
            query={"sslmode": ssl_mode} if ssl_mode else {},
        ).render_as_string(hide_password=False)

    return f"sqlite:///{DEFAULT_DATABASE_PATH.as_posix()}"


class Config:
    APP_NAME = "CloudOps Command Center"

    PORT = int(os.getenv("PORT", "5000"))
    ENVIRONMENT = os.getenv("ENVIRONMENT", "local")
    APP_VERSION = os.getenv("APP_VERSION", "1.0.0")
    COMMIT_ID = os.getenv("COMMIT_ID", "development")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-this-in-production")
    LOCAL_ADMIN_PASSWORD = os.getenv("LOCAL_ADMIN_PASSWORD", "admin123")
    LOCAL_BOOTSTRAP_DATABASE = os.getenv(
        "LOCAL_BOOTSTRAP_DATABASE",
        "true",
    ).lower() in {"1", "true", "yes"}
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-5-mini")
    ASSISTANT_RATE_LIMIT_PER_MINUTE = int(
        os.getenv("ASSISTANT_RATE_LIMIT_PER_MINUTE", "12")
    )
    ASSISTANT_REMOTE_TIMEOUT_SECONDS = int(
        os.getenv("ASSISTANT_REMOTE_TIMEOUT_SECONDS", "25")
    )

    DATABASE_URL = build_database_url()
