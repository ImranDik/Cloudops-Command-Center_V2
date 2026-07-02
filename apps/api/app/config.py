import os


class Config:
    APP_NAME = "CloudOps Command Center"

    ENVIRONMENT = os.getenv("ENVIRONMENT", "local")
    APP_VERSION = os.getenv("APP_VERSION", "1.0.0")
    COMMIT_ID = os.getenv("COMMIT_ID", "development")

    PORT = os.getenv("PORT")