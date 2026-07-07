import os
from dotenv import load_dotenv

# Load variables from the .env file
load_dotenv()


class Config:
    APP_NAME = "CloudOps Command Center"

    PORT = int(os.getenv("PORT", "5000"))
    ENVIRONMENT = os.getenv("ENVIRONMENT", "local")
    APP_VERSION = os.getenv("APP_VERSION", "1.0.0")
    COMMIT_ID = os.getenv("COMMIT_ID", "development")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-this-in-production")

    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://cloudops:cloudops@postgres:5432/cloudops"
    )