from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    PROJECT_NAME: str = "HATSUNE"
    PROJECT_DESCRIPTION: str = (
        "Human Adaptive Technology for Speech and Neural Expression"
    )
    VERSION: str = "0.1.0"
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"

    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000

    DATABASE_URL: str = "sqlite:///./data/hatsune.db"
    MODEL_DIR: str = "./trained_models"
    CORS_ORIGINS: List[str] = [
        "https://hatsune-app.vercel.app",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def data_dir(self) -> Path:
        return Path("./data")


settings = Settings()
