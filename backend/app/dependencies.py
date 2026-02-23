"""Dependency injection for FastAPI endpoints."""

from typing import AsyncGenerator

from fastapi import Header, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.database import AsyncSessionLocal
from app.services.medgemma import MedGemmaService
from app.services.storage import StorageService


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency for getting async database sessions.

    Yields:
        AsyncSession: Database session
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


def get_model_service(request: Request) -> MedGemmaService:
    """Dependency for getting MedGemma service.

    Args:
        request: FastAPI request object

    Returns:
        MedGemmaService instance from app state
    """
    return request.app.state.model_service


def get_storage_service(request: Request) -> StorageService:
    """Dependency for getting storage service.

    Args:
        request: FastAPI request object

    Returns:
        StorageService instance from app state
    """
    return request.app.state.storage_service


async def require_clinical_key(x_api_key: str = Header(..., alias="X-API-Key")) -> None:
    """Dependency that validates the clinical API key.

    Args:
        x_api_key: API key from X-API-Key header

    Raises:
        HTTPException: If the API key is invalid
    """
    settings = get_settings()
    if x_api_key != settings.api_key_clinical:
        raise HTTPException(status_code=403, detail="Invalid clinical API key")
