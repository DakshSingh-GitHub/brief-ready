"""Application configuration via Pydantic BaseSettings."""

from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    gemini_tier_label: str = "Gemini API Paid Tier"

    storage_backend: Literal["local", "firebase"] = "local"
    local_storage_dir: str = ".local_storage"
    firebase_storage_bucket: str = ""
    firebase_credentials_path: str = ""

    cors_origins: list[str] = ["http://localhost:3000"]
    rate_limit_per_hour: int = 15
    rate_limit_enabled: bool = True
    max_input_chars: int = 15000


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached runtime settings instance."""
    return Settings()
