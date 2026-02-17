# MedGemma SSI Risk Assessment Backend

FastAPI backend for surgical site infection (SSI) risk assessment using Google's MedGemma 1.5 4B multimodal medical AI model.

## Overview

This backend processes patient-submitted wound images and symptom questionnaires to generate AI-powered SSI risk assessments. It's designed for the [MedGemma Impact Challenge](https://www.kaggle.com/competitions/med-gemma-impact-challenge/).

### Architecture

- **Framework**: FastAPI (Python async web framework)
- **AI Model**: MedGemma 1.5 4B Instruction-Tuned (multimodal)
- **Database**: PostgreSQL (production) / SQLite (development)
- **Storage**: S3-compatible (MinIO locally, AWS S3/GCP Cloud Storage for production)
- **Processing**: Asynchronous inference with background tasks

## Prerequisites

- Python 3.11+
- Docker & Docker Compose (for local development)
- NVIDIA GPU with 16GB+ VRAM (recommended for MedGemma 4B)
  - For development without GPU: CPU mode available (slower)
  - For Apple Silicon: MPS backend supported

## Quick Start

### 1. Clone and Set Up

```bash
# Navigate to project directory
cd medgemma

# Copy environment template
cp .env.example .env

# Edit .env with your settings (use defaults for local dev)
nano .env
```

### 2. Install Dependencies

```bash
# Create virtual environment (if not already created)
python3.11 -m venv .venv

# Activate virtual environment
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Start Infrastructure Services

```bash
# Start PostgreSQL and MinIO
cd docker
docker-compose up -d db minio

# Wait for services to be ready (about 10 seconds)
# Check with: docker-compose ps
```

### 4. Run the API

```bash
# Return to project root
cd ..

# Run with uvicorn (with hot reload for development)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API**: http://localhost:8000
- **Interactive Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

### 5. Access Supporting Services

- **MinIO Console**: http://localhost:9001
  - Username: `minioadmin`
  - Password: `minioadmin`

- **PostgreSQL**: `localhost:5432`
  - Database: `ssi_db`
  - Username: `postgres`
  - Password: `postgres`

## API Endpoints

### POST /api/v1/assessments

Submit wound images and questionnaire for SSI risk assessment.

**Request** (multipart/form-data):
```bash
curl -X POST http://localhost:8000/api/v1/assessments \
  -F "images=@wound_photo_1.jpg" \
  -F "images=@wound_photo_2.jpg" \
  -F 'questionnaire={
    "patient_id": "123e4567-e89b-12d3-a456-426614174000",
    "surgery_type": "orthopedic_knee_replacement",
    "surgery_date": "2026-02-10",
    "wound_location": "right_knee",
    "symptoms": {
      "redness": true,
      "swelling": true,
      "discharge": false,
      "fever": false,
      "pain_level": 6
    },
    "days_post_surgery": 6,
    "antibiotics_taken": true,
    "chronic_conditions": ["diabetes"],
    "notes": "Wound appears inflamed"
  }'
```

**Response** (202 Accepted):
```json
{
  "assessment_id": "uuid",
  "status": "processing",
  "submitted_at": "2026-02-16T10:30:00Z"
}
```

### GET /api/v1/assessments/{assessment_id}

Retrieve assessment results.

**Response** (200 OK):
```json
{
  "assessment_id": "uuid",
  "patient_id": "uuid",
  "status": "completed",
  "risk_assessment": {
    "risk_level": "moderate",
    "risk_score": 0.68,
    "findings": ["Mild erythema surrounding surgical site", ...],
    "recommendations": ["Monitor for worsening symptoms", ...],
    "clinical_notes": "...",
    "requires_immediate_attention": false
  },
  "images": [{"url": "presigned_s3_url", ...}],
  "model_metadata": {
    "model_version": "google/medgemma-1.5-4b-it",
    "inference_time_seconds": 12.4
  }
}
```

### GET /api/v1/health

Health check endpoint.

**Response**:
```json
{
  "status": "healthy",
  "model_loaded": true,
  "gpu_available": true,
  "database_connected": true,
  "s3_connected": true,
  "version": "1.0.0"
}
```

## Development Workflow

### Running Without GPU

The backend includes a mock inference mode for development without GPU access:

```bash
# In .env file
DEBUG=true
MODEL_DEVICE=cpu
```

Mock mode returns realistic example assessments instantly, allowing frontend development without waiting for real inference.

### Database Migrations

```bash
# Initialize Alembic (if not already done)
alembic init alembic

# Create a migration
alembic revision --autogenerate -m "Description"

# Apply migrations
alembic upgrade head
```

### Testing

```bash
# Install dev dependencies
pip install -r requirements-dev.txt

# Run tests
pytest

# With coverage
pytest --cov=app tests/

# Run specific test file
pytest tests/test_api/test_assessments.py
```

### Code Quality

```bash
# Format code with black
black app/

# Lint with ruff
ruff check app/

# Type checking with mypy
mypy app/
```

## Configuration

All configuration is managed via environment variables (`.env` file or system environment).

### Key Settings

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL or SQLite connection URL | `postgresql+asyncpg://postgres:postgres@localhost:5432/ssi_db` |
| `S3_ENDPOINT` | S3 endpoint URL (MinIO for local dev) | `http://localhost:9000` |
| `MODEL_DEVICE` | Device for inference (`cuda`, `cpu`, `mps`) | `cuda` |
| `MODEL_DTYPE` | Model precision (`bfloat16`, `float16`, `float32`) | `bfloat16` |
| `DEBUG` | Enable debug mode (enables mock inference on CPU) | `false` |

See [.env.example](.env.example) for full configuration options.

## Project Structure

```
medgemma/
├── app/
│   ├── main.py                    # FastAPI app entry point
│   ├── config.py                  # Configuration management
│   ├── dependencies.py            # Dependency injection
│   │
│   ├── api/v1/endpoints/
│   │   ├── assessments.py         # Assessment endpoints
│   │   └── health.py              # Health check
│   │
│   ├── services/
│   │   ├── medgemma.py            # MedGemma model service
│   │   ├── storage.py             # S3 storage service
│   │   └── prompt_builder.py     # SSI prompt engineering
│   │
│   ├── models/
│   │   ├── database.py            # SQLAlchemy setup
│   │   └── assessment.py          # Assessment ORM model
│   │
│   ├── schemas/
│   │   └── assessment.py          # Pydantic request/response schemas
│   │
│   └── utils/
│       ├── image_processing.py    # Image validation
│       └── result_parser.py       # Parse MedGemma output
│
├── docker/
│   ├── Dockerfile                 # API container
│   └── docker-compose.yml         # Local services
│
├── tests/                         # Test suite
├── requirements.txt               # Python dependencies
└── .env.example                   # Environment template
```

## Deployment

### Docker (Full Stack)

To run the entire stack (API + DB + S3) in Docker:

1. Uncomment the `api` service in `docker/docker-compose.yml`
2. Build and run:

```bash
cd docker
docker-compose up --build
```

### Production Deployment

For production deployment to AWS/GCP/Azure:

1. **Use managed services**:
   - Database: AWS RDS (PostgreSQL), GCP Cloud SQL, or Azure Database
   - Storage: AWS S3, GCP Cloud Storage, or Azure Blob Storage
   - Compute: GPU-enabled VMs or Kubernetes with GPU nodes

2. **GPU Requirements**:
   - MedGemma 4B needs ~16GB VRAM
   - Recommended instances:
     - AWS: `g5.xlarge` (NVIDIA A10G, 24GB)
     - GCP: `n1-standard-4` + T4 GPU (16GB)
     - Azure: `NC6s_v3` (Tesla V100, 16GB)

3. **Environment Variables**:
   - Set all production values in `.env` or cloud secrets manager
   - Update `DATABASE_URL`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, etc.

4. **Security**:
   - Enable HTTPS via reverse proxy (nginx, cloud load balancer)
   - Update `CORS_ORIGINS` to match production domains
   - Use strong API keys for `API_KEY_PATIENT` and `API_KEY_CLINICAL`

## Troubleshooting

### Model Loading Issues

```
ERROR: Failed to load model
```

**Solutions**:
- Check GPU availability: `nvidia-smi` (for CUDA)
- Verify VRAM: MedGemma 4B needs ~16GB
- Try CPU mode: Set `MODEL_DEVICE=cpu` and `MODEL_DTYPE=float32`
- Check HuggingFace access: Model requires authentication for first download

### Database Connection Errors

```
ERROR: could not connect to server
```

**Solutions**:
- Ensure PostgreSQL is running: `docker-compose ps`
- Check `DATABASE_URL` in `.env`
- For SQLite: Ensure path is writable

### S3 Upload Failures

```
ERROR: Error uploading image
```

**Solutions**:
- Ensure MinIO is running: `docker-compose ps`
- Check bucket exists: Visit http://localhost:9001
- Verify `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` in `.env`

## License

This project is for the MedGemma Impact Challenge. See competition rules for usage terms.

## Support

For issues or questions:
1. Check the [plan document](.claude/plans/nested-exploring-seal.md)
2. Review API docs at http://localhost:8000/docs
3. Check logs for detailed error messages
