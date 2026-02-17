"""Health check endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.dependencies import get_db, get_model_service, get_storage_service
from app.schemas.health import HealthResponse
from app.services.medgemma import MedGemmaService
from app.services.storage import StorageService

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check(
    db: AsyncSession = Depends(get_db),
    model_service: MedGemmaService = Depends(get_model_service),
    storage_service: StorageService = Depends(get_storage_service),
):
    """Health check endpoint.

    Returns:
        Health status of all system components
    """
    settings = get_settings()

    # Check database connection
    db_connected = False
    try:
        await db.execute(text("SELECT 1"))
        db_connected = True
    except Exception:
        pass

    # Check S3 connection
    s3_connected = False
    try:
        await storage_service.ensure_bucket_exists()
        s3_connected = True
    except Exception:
        pass

    # Check model status
    model_loaded = MedGemmaService.is_initialized()
    gpu_available = MedGemmaService.is_gpu_available()

    # Determine overall status
    status = (
        "healthy" if (db_connected and s3_connected and model_loaded) else "degraded"
    )

    return HealthResponse(
        status=status,
        model_loaded=model_loaded,
        gpu_available=gpu_available,
        database_connected=db_connected,
        s3_connected=s3_connected,
        version=settings.app_version,
    )
