from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str
    secret_key: str
    algorithm: str
    access_token_expire_minutes: int
    openai_api_key: str
    redis_url: str = "redis://localhost:6379/0"
    cors_origins: str = "http://localhost:3000"
    ai_limit_per_minute: int = 10
    ai_limit_per_day: int = 50
    mock_external_apis: bool = False
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
