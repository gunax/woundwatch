"""Pydantic schemas for health check endpoint."""

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Health check response."""

    status: str = Field(..., description="Overall health status")
    model_loaded: bool = Field(..., description="Whether MedGemma model is loaded")
    gpu_available: bool = Field(..., description="Whether GPU is available")
    database_connected: bool = Field(..., description="Whether database is connected")
    s3_connected: bool = Field(..., description="Whether S3 storage is connected")
    version: str = Field(..., description="API version")
