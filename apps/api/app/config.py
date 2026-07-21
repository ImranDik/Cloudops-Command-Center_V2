import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

# Always resolve the local SQLite database from apps/api/instance.
# This avoids creating different databases based on the current working directory.
API_ROOT = Path(__file__).resolve().parents[1]
INSTANCE_DIR = API_ROOT / "instance"
INSTANCE_DIR.mkdir(parents=True, exist_ok=True)
DEFAULT_DATABASE_PATH = (INSTANCE_DIR / "cloudops-local.db").resolve()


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

    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{DEFAULT_DATABASE_PATH.as_posix()}",
    )
