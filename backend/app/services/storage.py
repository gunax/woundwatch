"""S3-compatible storage service for medical images."""

import logging
import uuid
from datetime import datetime
from typing import Dict, Any

import aioboto3
from botocore.exceptions import ClientError
from fastapi import UploadFile

from app.config import Settings

logger = logging.getLogger(__name__)


class StorageService:
    """S3-compatible storage service for wound images."""

    def __init__(self, settings: Settings):
        """Initialize storage service.

        Args:
            settings: Application settings
        """
        self.settings = settings
        self.session = aioboto3.Session()

    async def ensure_bucket_exists(self):
        """Ensure the S3 bucket exists (create if needed)."""
        try:
            async with self.session.client(
                "s3",
                endpoint_url=self.settings.s3_endpoint,
                aws_access_key_id=self.settings.s3_access_key,
                aws_secret_access_key=self.settings.s3_secret_key,
                region_name=self.settings.s3_region,
            ) as s3_client:
                # Check if bucket exists
                try:
                    await s3_client.head_bucket(Bucket=self.settings.s3_bucket)
                    logger.info(f"Bucket '{self.settings.s3_bucket}' exists")
                except ClientError:
                    # Bucket doesn't exist, create it
                    logger.info(f"Creating bucket '{self.settings.s3_bucket}'...")
                    await s3_client.create_bucket(Bucket=self.settings.s3_bucket)
                    logger.info(f"Bucket '{self.settings.s3_bucket}' created")

        except Exception as e:
            logger.error(f"Error ensuring bucket exists: {e}")
            raise

    async def upload_image(
        self, file: UploadFile, assessment_id: str, image_index: int, patient_id: str
    ) -> Dict[str, Any]:
        """Upload wound image to S3.

        Args:
            file: Uploaded file from FastAPI
            assessment_id: UUID of the assessment
            image_index: Index of the image (0, 1, 2)
            patient_id: UUID of the patient

        Returns:
            Dictionary with image metadata (key, url, upload timestamp)
        """
        try:
            # Generate unique image ID
            image_id = str(uuid.uuid4())

            # Determine file extension
            filename = file.filename or "image.jpg"
            ext = filename.split(".")[-1] if "." in filename else "jpg"

            # Build S3 key
            key = f"assessments/{assessment_id}/image_{image_index}_{image_id}.{ext}"

            # Read file content
            content = await file.read()

            # Upload to S3
            async with self.session.client(
                "s3",
                endpoint_url=self.settings.s3_endpoint,
                aws_access_key_id=self.settings.s3_access_key,
                aws_secret_access_key=self.settings.s3_secret_key,
                region_name=self.settings.s3_region,
            ) as s3_client:
                await s3_client.put_object(
                    Bucket=self.settings.s3_bucket,
                    Key=key,
                    Body=content,
                    ContentType=file.content_type or "image/jpeg",
                    Metadata={
                        "assessment_id": str(assessment_id),
                        "patient_id": str(patient_id),
                        "image_index": str(image_index),
                        "uploaded_at": datetime.utcnow().isoformat(),
                    },
                )

            logger.info(f"Image uploaded: {key}")

            # Return metadata
            return {
                "image_id": image_id,
                "key": key,
                "bucket": self.settings.s3_bucket,
                "index": image_index,
                "content_type": file.content_type,
                "uploaded_at": datetime.utcnow().isoformat(),
            }

        except Exception as e:
            logger.error(f"Error uploading image: {e}")
            raise

    async def generate_presigned_url(self, key: str, expiration: int = 3600) -> str:
        """Generate presigned URL for secure image access.

        Args:
            key: S3 object key
            expiration: URL expiration time in seconds (default 1 hour)

        Returns:
            Presigned URL string
        """
        try:
            async with self.session.client(
                "s3",
                endpoint_url=self.settings.s3_endpoint,
                aws_access_key_id=self.settings.s3_access_key,
                aws_secret_access_key=self.settings.s3_secret_key,
                region_name=self.settings.s3_region,
            ) as s3_client:
                url = await s3_client.generate_presigned_url(
                    "get_object",
                    Params={"Bucket": self.settings.s3_bucket, "Key": key},
                    ExpiresIn=expiration,
                )

            return url

        except Exception as e:
            logger.error(f"Error generating presigned URL: {e}")
            raise

    async def download_image(self, key: str) -> bytes:
        """Download image from S3.

        Args:
            key: S3 object key

        Returns:
            Image bytes
        """
        try:
            async with self.session.client(
                "s3",
                endpoint_url=self.settings.s3_endpoint,
                aws_access_key_id=self.settings.s3_access_key,
                aws_secret_access_key=self.settings.s3_secret_key,
                region_name=self.settings.s3_region,
            ) as s3_client:
                response = await s3_client.get_object(
                    Bucket=self.settings.s3_bucket, Key=key
                )

                # Read the streaming body
                async with response["Body"] as stream:
                    content = await stream.read()

            return content

        except Exception as e:
            logger.error(f"Error downloading image: {e}")
            raise

    async def delete_image(self, key: str):
        """Delete image from S3.

        Args:
            key: S3 object key
        """
        try:
            async with self.session.client(
                "s3",
                endpoint_url=self.settings.s3_endpoint,
                aws_access_key_id=self.settings.s3_access_key,
                aws_secret_access_key=self.settings.s3_secret_key,
                region_name=self.settings.s3_region,
            ) as s3_client:
                await s3_client.delete_object(Bucket=self.settings.s3_bucket, Key=key)

            logger.info(f"Image deleted: {key}")

        except Exception as e:
            logger.error(f"Error deleting image: {e}")
            raise
