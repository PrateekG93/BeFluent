from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # Groq API key — used for both Whisper STT and Llama evaluation calls
    GROQ_API_KEY: str

    # Reuse your existing ResearchMind Atlas cluster connection string here.
    # Just point MONGODB_DB_NAME at a *new* database name so data doesn't mix.
    MONGODB_URI: str
    MONGODB_DB_NAME: str = "FluentAI"

    # Comma-separated list of allowed frontend origins (Antigravity dev server,
    # localhost, and later your Vercel domain)
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # Models
    STT_MODEL: str = "whisper-large-v3-turbo"
    EVAL_MODEL: str = "llama-3.3-70b-versatile"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    class Config:
        env_file = ".env"


settings = Settings()
