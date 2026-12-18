from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str
    secret_key: str
    algorithm: str
    access_token_expire_minutes: int
    openai_api_key: str

    mock_external_apis: bool = False
    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()
