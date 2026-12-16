from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_URL: str = "http://localhost:3000"
    DATABASE_URL: str = "postgresql+psycopg2://pdf_user:change_this_password@postgres:5432/pdf_assistant"
    REDIS_URL: str = "redis://redis:6379/0"
    CHROMA_URL: str = "http://chromadb:8000"
    CHROMA_COLLECTION: str = "pdf_chunks"
    UPLOAD_DIR: str = "/app/storage/uploads"
    MAX_UPLOAD_SIZE_MB: int = 25
    CHUNK_SIZE: int = 1200
    CHUNK_OVERLAP: int = 200
    RAG_TOP_K: int = 5
    RAG_DISTANCE_THRESHOLD: float = 1.2
    AI_PROVIDER: str = "gemini"
    GEMINI_API_KEY: str = ""
    GEMINI_API_BASE_URL: str = "https://generativelanguage.googleapis.com"
    GEMINI_EMBEDDING_MODEL: str = "text-embedding-004"
    GEMINI_LLM_MODEL: str = "gemini-2.0-flash"
    PAYLOAD_SECRET: str = "replace_with_a_long_random_secret"


settings = Settings()
