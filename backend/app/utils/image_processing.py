"""Image processing utilities."""

import io
from typing import List

from fastapi import UploadFile, HTTPException
from PIL import Image

from app.config import Settings


async def validate_and_process_image(
    file: UploadFile, settings: Settings
) -> Image.Image:
    """Validate and convert uploaded file to PIL Image.

    Args:
        file: Uploaded file from FastAPI
        settings: Application settings

    Returns:
        PIL Image object

    Raises:
        HTTPException: If validation fails
    """
    # Check file size
    content = await file.read()
    size_mb = len(content) / (1024 * 1024)

    if size_mb > settings.max_image_size_mb:
        raise HTTPException(
            status_code=400,
            detail=f"Image size ({size_mb:.1f}MB) exceeds maximum ({settings.max_image_size_mb}MB)",
        )

    # Check file format
    filename = file.filename or ""
    ext = f".{filename.split('.')[-1].lower()}" if "." in filename else ""

    if ext not in settings.allowed_image_formats:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid image format '{ext}'. Allowed formats: {settings.allowed_image_formats}",
        )

    # Convert to PIL Image
    try:
        image = Image.open(io.BytesIO(content))

        # Verify it's a valid image
        image.verify()

        # Re-open after verify (verify() closes the file)
        image = Image.open(io.BytesIO(content))

        # Convert to RGB if needed (handles RGBA, grayscale, etc.)
        if image.mode != "RGB":
            image = image.convert("RGB")

        return image

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {str(e)}")


async def validate_images(
    files: List[UploadFile], settings: Settings
) -> List[Image.Image]:
    """Validate multiple uploaded images.

    Args:
        files: List of uploaded files
        settings: Application settings

    Returns:
        List of PIL Image objects

    Raises:
        HTTPException: If validation fails
    """
    if len(files) == 0:
        raise HTTPException(status_code=400, detail="At least one image is required")

    if len(files) > settings.max_images_per_assessment:
        raise HTTPException(
            status_code=400,
            detail=f"Too many images. Maximum {settings.max_images_per_assessment} images allowed",
        )

    images = []
    for file in files:
        # Reset file position
        await file.seek(0)

        image = await validate_and_process_image(file, settings)
        images.append(image)

    return images
