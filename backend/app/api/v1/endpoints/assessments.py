"""Assessment endpoints for SSI risk assessment."""

import asyncio
import json
import logging
import time
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from PIL import Image
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.dependencies import get_db, get_model_service, get_storage_service, require_clinical_key
from app.models.assessment import Assessment, AssessmentStatus, RiskLevel
from app.schemas.assessment import (
    AssessmentCreateResponse,
    AssessmentListItem,
    AssessmentListResponse,
    AssessmentResponse,
    ImageMetadata,
    ModelMetadata,
    QuestionnaireSchema,
    RiskAssessmentResult,
)
from app.services.medgemma import MedGemmaService
from app.services.prompt_builder import SSIPromptBuilder
from app.services.storage import StorageService
from app.utils.image_processing import validate_images
from app.utils.result_parser import AssessmentResultParser

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/assessments", response_model=AssessmentListResponse)
async def list_assessments(
    status: Optional[str] = Query(None, description="Filter by status"),
    risk_level: Optional[str] = Query(None, description="Filter by risk level"),
    patient_id: Optional[UUID] = Query(None, description="Filter by patient ID"),
    limit: int = Query(20, ge=0, le=100, description="Max items to return"),
    offset: int = Query(0, ge=0, description="Number of items to skip"),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_clinical_key),
):
    """List assessments with optional filters. Requires clinical API key."""
    query = select(Assessment).order_by(Assessment.submitted_at.desc())
    count_query = select(func.count()).select_from(Assessment)

    if status:
        query = query.where(Assessment.status == AssessmentStatus(status))
        count_query = count_query.where(Assessment.status == AssessmentStatus(status))
    if risk_level:
        query = query.where(Assessment.risk_level == RiskLevel[risk_level.upper()])
        count_query = count_query.where(Assessment.risk_level == RiskLevel[risk_level.upper()])
    if patient_id:
        query = query.where(Assessment.patient_id == patient_id)
        count_query = count_query.where(Assessment.patient_id == patient_id)

    total = await db.scalar(count_query) or 0
    result = await db.execute(query.offset(offset).limit(limit))
    assessments = result.scalars().all()

    return AssessmentListResponse(
        assessments=[
            AssessmentListItem(
                assessment_id=a.id,
                patient_id=a.patient_id,
                status=a.status.value,
                submitted_at=a.submitted_at,
                completed_at=a.completed_at,
                risk_level=a.risk_level.value if a.risk_level else None,
                requires_immediate_attention=a.requires_immediate_attention,
            )
            for a in assessments
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.post("/assessments", response_model=AssessmentCreateResponse, status_code=202)
async def create_assessment(
    images: List[UploadFile] = File(..., description="1-3 wound photo files"),
    questionnaire: str = Form(..., description="JSON string of questionnaire data"),
    db: AsyncSession = Depends(get_db),
    model_service: MedGemmaService = Depends(get_model_service),
    storage_service: StorageService = Depends(get_storage_service),
):
    """Submit wound images and questionnaire for SSI risk assessment.

    Args:
        images: List of uploaded image files (1-3 images)
        questionnaire: JSON string containing patient questionnaire data
        db: Database session
        model_service: MedGemma model service
        storage_service: S3 storage service

    Returns:
        Assessment ID and status (202 Accepted)
    """
    settings = get_settings()

    # Parse questionnaire JSON
    try:
        questionnaire_data = json.loads(questionnaire)
        questionnaire_obj = QuestionnaireSchema(**questionnaire_data)
    except json.JSONDecodeError as e:
        raise HTTPException(
            status_code=400, detail=f"Invalid JSON in questionnaire: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=400, detail=f"Invalid questionnaire data: {str(e)}"
        )

    # Validate images
    try:
        pil_images = await validate_images(images, settings)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=400, detail=f"Image validation failed: {str(e)}"
        )

    # Create assessment record
    assessment = Assessment(
        patient_id=questionnaire_obj.patient_id,
        questionnaire=questionnaire_obj.model_dump(mode='json'),
        status=AssessmentStatus.PROCESSING,
        image_metadata=[],  # Will be populated after upload
    )

    db.add(assessment)
    await db.commit()
    await db.refresh(assessment)

    logger.info(
        f"Created assessment {assessment.id} for patient {assessment.patient_id}"
    )

    # Upload images to S3
    image_metadata = []
    try:
        for idx, image_file in enumerate(images):
            # Reset file position
            await image_file.seek(0)

            # Upload to S3
            img_meta = await storage_service.upload_image(
                image_file, str(assessment.id), idx, str(questionnaire_obj.patient_id)
            )
            image_metadata.append(img_meta)

        # Update assessment with image metadata
        assessment.image_metadata = image_metadata
        await db.commit()

        logger.info(
            f"Uploaded {len(image_metadata)} images for assessment {assessment.id}"
        )

    except Exception as e:
        logger.error(f"Failed to upload images for assessment {assessment.id}: {e}")
        assessment.status = AssessmentStatus.FAILED
        assessment.error_message = f"Image upload failed: {str(e)}"
        await db.commit()
        raise HTTPException(status_code=500, detail="Failed to upload images")

    # Start background processing
    asyncio.create_task(
        process_assessment_background(
            assessment.id, pil_images, questionnaire_obj, model_service, storage_service
        )
    )

    logger.info(f"Started background processing for assessment {assessment.id}")

    return AssessmentCreateResponse(
        assessment_id=assessment.id,
        status=assessment.status.value,
        submitted_at=assessment.submitted_at,
    )


@router.get("/assessments/{assessment_id}", response_model=AssessmentResponse)
async def get_assessment(
    assessment_id: UUID,
    db: AsyncSession = Depends(get_db),
    storage_service: StorageService = Depends(get_storage_service),
):
    """Retrieve assessment results.

    Args:
        assessment_id: UUID of the assessment
        db: Database session
        storage_service: S3 storage service

    Returns:
        Complete assessment data with results
    """
    # Query assessment
    assessment = await db.get(Assessment, assessment_id)

    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    # Generate presigned URLs for images
    images_with_urls = []
    for img_meta in assessment.image_metadata:
        try:
            url = await storage_service.generate_presigned_url(img_meta["key"])
            images_with_urls.append(
                ImageMetadata(
                    image_id=img_meta["image_id"],
                    key=img_meta["key"],
                    url=url,
                    index=img_meta["index"],
                    uploaded_at=img_meta["uploaded_at"],
                )
            )
        except Exception as e:
            logger.error(f"Failed to generate presigned URL for {img_meta['key']}: {e}")
            # Include without URL
            images_with_urls.append(
                ImageMetadata(
                    image_id=img_meta["image_id"],
                    key=img_meta["key"],
                    url=None,
                    index=img_meta["index"],
                    uploaded_at=img_meta["uploaded_at"],
                )
            )

    # Build risk assessment result if completed
    risk_assessment = None
    if assessment.status == AssessmentStatus.COMPLETED and assessment.risk_level:
        risk_assessment = RiskAssessmentResult(
            risk_level=assessment.risk_level.value,
            risk_score=assessment.risk_score or 0.0,
            findings=assessment.findings or [],
            recommendations=assessment.recommendations or [],
            clinical_notes=assessment.clinical_notes or "",
            requires_immediate_attention=assessment.requires_immediate_attention,
        )

    # Build model metadata if available
    model_metadata = None
    if assessment.model_version:
        model_metadata = ModelMetadata(
            model_version=assessment.model_version,
            inference_time_seconds=assessment.inference_time_seconds or 0.0,
            prompt_tokens=assessment.prompt_tokens,
            generated_tokens=assessment.generated_tokens,
        )

    return AssessmentResponse(
        assessment_id=assessment.id,
        patient_id=assessment.patient_id,
        status=assessment.status.value,
        submitted_at=assessment.submitted_at,
        completed_at=assessment.completed_at,
        questionnaire=QuestionnaireSchema(**assessment.questionnaire),
        risk_assessment=risk_assessment,
        images=images_with_urls,
        model_metadata=model_metadata,
        error_message=assessment.error_message,
    )


async def process_assessment_background(
    assessment_id: UUID,
    images: List[Image.Image],
    questionnaire: QuestionnaireSchema,
    model_service: MedGemmaService,
    storage_service: StorageService,
):
    """Background task to process assessment with MedGemma.

    Args:
        assessment_id: UUID of the assessment
        images: List of PIL Image objects
        questionnaire: Patient questionnaire data
        model_service: MedGemma model service
        storage_service: S3 storage service
    """
    settings = get_settings()

    # Get a new database session for background task
    from app.models.database import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        try:
            logger.info(f"Processing assessment {assessment_id}")
            start_time = time.time()

            # Build SSI-specific prompt
            prompt = SSIPromptBuilder.build_prompt(questionnaire.model_dump())
            logger.debug(f"Built prompt for assessment {assessment_id}")

            # Run inference
            result_text = await model_service.generate_assessment(images, prompt)
            logger.info(f"Completed inference for assessment {assessment_id}")

            # Parse results
            parsed_result = AssessmentResultParser.parse(result_text)

            # Calculate inference time
            inference_time = time.time() - start_time

            # Update assessment in database
            assessment = await db.get(Assessment, assessment_id)
            if assessment:
                assessment.status = AssessmentStatus.COMPLETED
                assessment.completed_at = datetime.utcnow()

                # Map risk level string to enum
                risk_level_str = parsed_result["risk_level"]
                assessment.risk_level = RiskLevel[risk_level_str.upper()]

                assessment.risk_score = parsed_result["risk_score"]
                assessment.findings = parsed_result["findings"]
                assessment.recommendations = parsed_result["recommendations"]
                assessment.clinical_notes = parsed_result["clinical_notes"]
                assessment.requires_immediate_attention = parsed_result[
                    "requires_immediate_attention"
                ]

                assessment.model_version = settings.model_name
                assessment.inference_time_seconds = inference_time

                await db.commit()

                logger.info(
                    f"Assessment {assessment_id} completed successfully. "
                    f"Risk level: {risk_level_str}, Time: {inference_time:.2f}s"
                )
            else:
                logger.error(
                    f"Assessment {assessment_id} not found during background processing"
                )

        except Exception as e:
            logger.error(
                f"Assessment {assessment_id} processing failed: {e}", exc_info=True
            )

            # Mark as failed
            assessment = await db.get(Assessment, assessment_id)
            if assessment:
                assessment.status = AssessmentStatus.FAILED
                assessment.error_message = str(e)
                await db.commit()
