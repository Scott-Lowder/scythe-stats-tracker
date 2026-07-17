from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/ is the project root for local data (sqlite, uploads)
BACKEND_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = BACKEND_ROOT / "data"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Scythe Stats Tracker API"
    api_v1_prefix: str = "/api/v1"
    # SQLite for early development; swap URL later for PostgreSQL
    database_url: str = f"sqlite:///{DATA_DIR / 'scythe.db'}"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    upload_dir: Path = DATA_DIR / "uploads"


settings = Settings()
