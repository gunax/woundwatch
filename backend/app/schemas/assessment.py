"""Pydantic schemas for assessment endpoints."""

from datetime import date, datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


# Symptoms schema
class SymptomsSchema(BaseModel):
    """Patient-reported symptoms."""

    redness: bool = Field(..., description="Presence of redness around wound")
    swelling: bool = Field(..., description="Presence of swelling")
    discharge: bool = Field(..., description="Presence of discharge")
    fever: bool = Field(..., description="Presence of fever")
    pain_level: int = Field(..., ge=0, le=10, description="Pain level from 0-10")


# Questionnaire schema
class QuestionnaireSchema(BaseModel):
    """Patient questionnaire data."""

    patient_id: UUID = Field(..., description="Patient UUID")
    surgery_type: str = Field(..., description="Type of surgery performed")
    surgery_date: date = Field(..., description="Date of surgery")
    wound_location: str = Field(..., description="Location of surgical wound")
    symptoms: Optional[SymptomsSchema] = Field(None, description="Current symptoms")
    days_post_surgery: int = Field(..., ge=0, description="Days since surgery")
    antibiotics_taken: Optional[bool] = Field(
        None, description="Whether patient is taking antibiotics"
    )
    chronic_conditions: List[str] = Field(
        default_factory=list, description="List of chronic conditions"
    )
    notes: Optional[str] = Field(None, description="Additional notes from patient")

    @field_validator("surgery_date")
    @classmethod
    def surgery_date_not_future(cls, v: date) -> date:
        """Validate surgery date is not in the future."""
        if v > date.today():
            raise ValueError("Surgery date cannot be in the future")
        return v

    @field_validator("surgery_type", "wound_location")
    @classmethod
    def not_empty(cls, v: str) -> str:
        """Validate string fields are not empty."""
        if not v or not v.strip():
            raise ValueError("Field cannot be empty")
        return v.strip()


# Assessment creation response (202 Accepted)
class AssessmentCreateResponse(BaseModel):
    """Response when assessment is submitted."""

    assessment_id: UUID = Field(..., description="Unique assessment ID")
    status: str = Field(..., description="Processing status")
    submitted_at: datetime = Field(..., description="Submission timestamp")

    class Config:
        from_attributes = True


# Risk assessment result
class RiskAssessmentResult(BaseModel):
    """Risk assessment results from MedGemma."""

    risk_level: str = Field(
        ..., description="Risk level: low, moderate, high, critical"
    )
    risk_score: float = Field(..., ge=0, le=1, description="Risk score 0-1")
    findings: List[str] = Field(..., description="Clinical findings from images")
    recommendations: List[str] = Field(..., description="Clinical recommendations")
    clinical_notes: str = Field(..., description="Detailed clinical notes")
    requires_immediate_attention: bool = Field(
        ..., description="Whether immediate attention is needed"
    )


# Image metadata
class ImageMetadata(BaseModel):
    """Metadata for uploaded images."""

    image_id: str = Field(..., description="Unique image ID")
    key: str = Field(..., description="S3 object key")
    url: Optional[str] = Field(None, description="Presigned URL for viewing")
    index: int = Field(..., description="Image index")
    uploaded_at: str = Field(..., description="Upload timestamp")


# Model metadata
class ModelMetadata(BaseModel):
    """Model inference metadata."""

    model_version: str = Field(..., description="Model version used")
    inference_time_seconds: float = Field(..., description="Inference duration")
    prompt_tokens: Optional[int] = Field(None, description="Number of prompt tokens")
    generated_tokens: Optional[int] = Field(
        None, description="Number of generated tokens"
    )


# Full assessment response
class AssessmentResponse(BaseModel):
    """Complete assessment response."""

    assessment_id: UUID = Field(..., description="Unique assessment ID")
    patient_id: UUID = Field(..., description="Patient UUID")
    status: str = Field(..., description="Processing status")
    submitted_at: datetime = Field(..., description="Submission timestamp")
    completed_at: Optional[datetime] = Field(None, description="Completion timestamp")

    questionnaire: QuestionnaireSchema = Field(
        ..., description="Original questionnaire"
    )
    risk_assessment: Optional[RiskAssessmentResult] = Field(
        None, description="Risk assessment results"
    )
    images: List[ImageMetadata] = Field(..., description="Image metadata with URLs")
    model_metadata: Optional[ModelMetadata] = Field(
        None, description="Model inference metadata"
    )

    error_message: Optional[str] = Field(None, description="Error message if failed")

    class Config:
        from_attributes = True


# List assessments response
class AssessmentListItem(BaseModel):
    """Summary of assessment for list view."""

    assessment_id: UUID
    patient_id: UUID
    status: str
    submitted_at: datetime
    completed_at: Optional[datetime]
    risk_level: Optional[str]
    requires_immediate_attention: Optional[bool]

    class Config:
        from_attributes = True


class AssessmentListResponse(BaseModel):
    """Paginated list of assessments."""

    assessments: List[AssessmentListItem]
    total: int
    limit: int
    offset: int
