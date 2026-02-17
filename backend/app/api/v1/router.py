"""API v1 router aggregator."""

from fastapi import APIRouter

from app.api.v1.endpoints import assessments, health

# Create v1 router
api_router = APIRouter()

# Include endpoint routers
api_router.include_router(health.router, tags=["health"])
api_router.include_router(assessments.router, tags=["assessments"])
