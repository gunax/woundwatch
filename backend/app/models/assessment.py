"""Assessment ORM model."""

import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.types import TypeDecorator

from app.models.database import Base


class AssessmentStatus(str, enum.Enum):
    """Assessment processing status."""

    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class RiskLevel(str, enum.Enum):
    """Risk level classification."""

    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    CRITICAL = "critical"


# Custom JSON type that works with both PostgreSQL and SQLite
class JSONType(TypeDecorator):
    """Portable JSON type."""

    impl = Text
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            import json

            return json.dumps(value)
        return value

    def process_result_value(self, value, dialect):
        if value is not None:
            import json

            return json.loads(value)
        return value


# Use JSON for PostgreSQL, JSONType for SQLite
def get_json_column():
    """Get appropriate JSON column type based on database."""
    return Column(JSON().with_variant(JSONType, "sqlite"))


class Assessment(Base):
    """Assessment model for storing SSI risk assessments."""

    __tablename__ = "assessments"

    # Primary key
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)

    # Patient identification
    patient_id = Column(UUID(as_uuid=True), nullable=False, index=True)

    # Status tracking
    status = Column(
        Enum(AssessmentStatus),
        default=AssessmentStatus.PROCESSING,
        nullable=False,
        index=True,
    )

    # Timestamps
    submitted_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    completed_at = Column(DateTime, nullable=True)

    # Input data (stored as JSON)
    questionnaire = Column(JSON().with_variant(JSONType, "sqlite"), nullable=False)
    image_metadata = Column(JSON().with_variant(JSONType, "sqlite"), nullable=False)

    # Assessment results
    risk_level = Column(Enum(RiskLevel), nullable=True)
    risk_score = Column(Float, nullable=True)  # 0.0 - 1.0
    findings = Column(JSON().with_variant(JSONType, "sqlite"), nullable=True)
    recommendations = Column(JSON().with_variant(JSONType, "sqlite"), nullable=True)
    clinical_notes = Column(Text, nullable=True)
    requires_immediate_attention = Column(Boolean, default=False, nullable=False)

    # Model metadata
    model_version = Column(String(255), nullable=True)
    inference_time_seconds = Column(Float, nullable=True)
    prompt_tokens = Column(Integer, nullable=True)
    generated_tokens = Column(Integer, nullable=True)

    # Error handling
    error_message = Column(Text, nullable=True)

    # Additional indexes for common queries
    __table_args__ = (
        Index("idx_patient_submitted", "patient_id", "submitted_at"),
        Index("idx_status_submitted", "status", "submitted_at"),
    )

    def __repr__(self):
        return f"<Assessment(id={self.id}, patient_id={self.patient_id}, status={self.status})>"
