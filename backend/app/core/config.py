from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    database_url: str = "postgresql://postgres:postgres@localhost:5432/sovisal_wedding"
    pgrst_jwt_secret: str = "dev-super-secret-jwt-key-change-in-production-32chars"
    admin_password: str = "changeme-admin-password"
    cors_origin: str = "http://localhost:5173,http://127.0.0.1:5173"
    bot_token: str = ""
    chat_id: str = ""
    admin_token_ttl_seconds: int = 8 * 60 * 60

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origin.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
