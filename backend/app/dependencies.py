"""Dependency injection for FastAPI endpoints."""

from typing import AsyncGenerator

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession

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
