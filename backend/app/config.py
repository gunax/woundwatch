"""Application configuration using Pydantic Settings."""

from functools import lru_cache
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # App metadata
    app_name: str = "SSI Risk Assessment API"
    app_version: str = "1.0.0"
    debug: bool = False

    # API Security
    api_key_patient: str = Field(default="dev_patient_key")
    api_key_clinical: str = Field(default="dev_clinical_key")
    cors_origins: List[str] = Field(
        default=["http://localhost:3000", "http://localhost:3001", "http://localhost:8080"]
    )

    # Database
    database_url: str = Field(
        default="postgresql+asyncpg://postgres:postgres@localhost:5432/ssi_db",
        description="Async database URL (use sqlite+aiosqlite:///./ssi_assessment.db for SQLite)",
    )

    # S3 Storage
    s3_endpoint: str = Field(
        default="http://localhost:9000", description="S3 endpoint URL"
    )
    s3_access_key: str = Field(default="minioadmin")
    s3_secret_key: str = Field(default="minioadmin")
    s3_bucket: str = Field(default="ssi-assessments")
    s3_region: str = Field(default="us-east-1")

    # MedGemma Model
    model_name: str = Field(default="google/medgemma-1.5-4b-it")
    model_device: str = Field(
        default="cuda", description="Device for model inference: cuda, cpu, or mps"
    )
    model_dtype: str = Field(
        default="bfloat16", description="Model dtype: bfloat16, float16, or float32"
    )
    max_new_tokens: int = Field(default=2000, description="Max tokens to generate")

    # Processing limits
    max_images_per_assessment: int = Field(default=3)
    max_image_size_mb: int = Field(default=10)
    allowed_image_formats: List[str] = Field(default=[".jpg", ".jpeg", ".png"])

    # Thread pool for inference
    inference_workers: int = Field(
        default=2, description="Number of thread pool workers for inference"
    )

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", case_sensitive=False, extra="ignore"
    )


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()
