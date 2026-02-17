"""MedGemma model service for SSI risk assessment inference."""

import asyncio
import logging
from typing import List, Optional

import torch
from PIL import Image
from transformers import pipeline

from app.config import Settings

logger = logging.getLogger(__name__)


class MedGemmaService:
    """Singleton service for MedGemma model inference.

    The model is loaded once at application startup and reused for all inference requests.
    Inference is run in a thread pool to avoid blocking the async event loop.
    """

    _instance: Optional["MedGemmaService"] = None
    _pipeline = None
    _lock = asyncio.Lock()
    _settings: Optional[Settings] = None

    def __init__(self):
        """Private constructor. Use initialize() class method instead."""
        pass

    @classmethod
    async def initialize(cls, settings: Settings) -> "MedGemmaService":
        """Initialize the MedGemma service (call once at startup).

        Args:
            settings: Application settings

        Returns:
            MedGemmaService instance
        """
        async with cls._lock:
            if cls._instance is None:
                logger.info("Initializing MedGemma service...")
                cls._instance = cls()
                cls._settings = settings

                # Load model in thread to avoid blocking startup
                await asyncio.to_thread(cls._load_model, settings)
                logger.info("MedGemma service initialized successfully")

            return cls._instance

    @classmethod
    def _load_model(cls, settings: Settings):
        """Load the MedGemma model (synchronous operation).

        Args:
            settings: Application settings
        """
        try:
            # Determine device
            device = settings.model_device.lower()

            # Check GPU availability
            if device == "cuda" and not torch.cuda.is_available():
                logger.warning("CUDA requested but not available. Falling back to CPU.")
                device = "cpu"
            elif device == "mps" and not torch.backends.mps.is_available():
                logger.warning("MPS requested but not available. Falling back to CPU.")
                device = "cpu"

            # Determine dtype
            dtype_str = settings.model_dtype.lower()
            if dtype_str == "bfloat16":
                dtype = torch.bfloat16
            elif dtype_str == "float16":
                dtype = torch.float16
            else:
                dtype = torch.float32

            # Adjust dtype for CPU
            if device == "cpu" and dtype in [torch.bfloat16, torch.float16]:
                logger.warning(f"{dtype_str} not well supported on CPU. Using float32.")
                dtype = torch.float32

            # Enable mock mode for development without GPU
            if settings.debug and device == "cpu":
                logger.warning(
                    "Debug mode with CPU device - mock inference will be used"
                )
                cls._pipeline = None
                return

            logger.info(f"Loading model: {settings.model_name}")
            logger.info(f"Device: {device}, Dtype: {dtype}")

            # Load pipeline using the same pattern as sample_inference.py
            cls._pipeline = pipeline(
                "image-text-to-text",
                model=settings.model_name,
                device=device if device != "cpu" else None,
                torch_dtype=dtype,
            )

            logger.info("Model loaded successfully")

            # Log GPU info if available
            if device == "cuda":
                gpu_name = torch.cuda.get_device_name(0)
                gpu_memory = torch.cuda.get_device_properties(0).total_memory / 1e9
                logger.info(f"GPU: {gpu_name} ({gpu_memory:.1f}GB)")

        except Exception as e:
            logger.error(f"Failed to load model: {e}")
            raise

    async def generate_assessment(self, images: List[Image.Image], prompt: str) -> str:
        """Generate SSI risk assessment from wound images and clinical prompt.

        Args:
            images: List of PIL Image objects (wound photos)
            prompt: Clinical prompt with patient information

        Returns:
            Generated assessment text from MedGemma
        """
        if self._pipeline is None:
            # Mock mode for development
            return self._mock_inference(prompt, len(images))

        # Run inference in thread pool to avoid blocking
        result = await asyncio.to_thread(self._sync_inference, images, prompt)

        return result

    def _sync_inference(self, images: List[Image.Image], prompt: str) -> str:
        """Synchronous inference call (runs in thread pool).

        Args:
            images: List of PIL Image objects
            prompt: Clinical prompt text

        Returns:
            Generated text from model
        """
        try:
            # Build multimodal message following sample_inference.py pattern
            content = []

            # Add all images first
            for image in images:
                content.append({"type": "image", "image": image})

            # Add text prompt
            content.append({"type": "text", "text": prompt})

            # Create message
            messages = [{"role": "user", "content": content}]

            # Run inference
            output = self._pipeline(
                text=messages, max_new_tokens=self._settings.max_new_tokens
            )

            # Extract generated text from last message
            generated_text = output[0]["generated_text"][-1]["content"]

            return generated_text

        except Exception as e:
            logger.error(f"Inference failed: {e}")
            raise

    def _mock_inference(self, prompt: str, num_images: int) -> str:
        """Mock inference for development without GPU.

        Args:
            prompt: Clinical prompt
            num_images: Number of images submitted

        Returns:
            Mock assessment text
        """
        logger.warning("Using mock inference (GPU not available or debug mode)")

        return f"""MOCK ASSESSMENT (Development Mode)

Based on {num_images} wound image(s) and patient information provided:

RISK LEVEL: MODERATE

FINDINGS:
- Mild erythema observed at surgical site perimeter
- Suture line appears intact with no separation
- No purulent discharge visible in images
- Slight edema consistent with post-operative day {6}
- Tissue coloration within normal healing range

RECOMMENDATIONS:
- Continue current antibiotic regimen as prescribed
- Monitor wound site daily for changes
- Schedule follow-up appointment within 48-72 hours
- Watch for increased redness, swelling, or discharge
- Maintain proper wound care hygiene

CLINICAL NOTES:
Patient presents on post-operative day 6 with mild inflammatory symptoms that appear consistent with normal healing response. The combination of controlled symptoms while on antibiotics and absence of purulent discharge suggests lower immediate infection risk. However, given the presence of diabetes as a comorbidity, continued close monitoring is warranted.

IMMEDIATE ATTENTION REQUIRED: No

Note: This is a MOCK response for development purposes.
In production, this will be replaced with actual MedGemma model inference.
"""

    @classmethod
    def is_initialized(cls) -> bool:
        """Check if the service is initialized."""
        return cls._instance is not None

    @classmethod
    def is_gpu_available(cls) -> bool:
        """Check if GPU is available and being used."""
        if cls._pipeline is None:
            return False

        device = cls._settings.model_device.lower()
        if device == "cuda":
            return torch.cuda.is_available()
        elif device == "mps":
            return torch.backends.mps.is_available()

        return False
