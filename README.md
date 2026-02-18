# MedGemma SSI Risk Assessment System

AI-powered Surgical Site Infection (SSI) risk assessment system for the [MedGemma Impact Challenge](https://www.kaggle.com/competitions/med-gemma-impact-challenge/overview).

## Architecture

This is a monorepo containing the following components:

```
medgemma/
├── backend/              # FastAPI backend with MedGemma AI model
│   ├── app/              # Application code (API, services, models)
│   └── docker/           # Docker Compose for PostgreSQL + MinIO
├── patient-portal/       # Next.js patient-facing web app (PWA)
└── clinical-dashboard/   # (Planned) Clinical dashboard for healthcare providers
```

## Prerequisites

- **Docker and Docker Compose** - for PostgreSQL and MinIO
- **Python 3.11+** - for the backend
- **Node.js 18+** - for the patient portal

### Optional

- NVIDIA GPU with 16GB+ VRAM for real MedGemma inference
- Apple Silicon Macs can use MPS backend
- CPU mode available for development (uses mock inference)

## Running the Application

### 1. Start Infrastructure (PostgreSQL + MinIO)

```bash
cd backend/docker
docker-compose up -d
```

This starts:
- **PostgreSQL** on `localhost:5432`
- **MinIO** (S3-compatible storage) on `localhost:9000`
- **MinIO Console** on `localhost:9001` (user: `minioadmin` / pass: `minioadmin`)

Verify services are running:
```bash
docker-compose ps
```

### 2. Start the Backend API

```bash
cd backend

# Create and activate virtual environment (first time only)
python3.11 -m venv .venv
source .venv/bin/activate

# Install dependencies (first time only)
pip install -r requirements.txt

# Copy environment config (first time only)
cp .env.example .env

# Start the API server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API**: http://localhost:8000
- **Swagger Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

> For development without a GPU, set `DEBUG=true` and `MODEL_DEVICE=cpu` in `.env`.
> This enables mock inference that returns realistic example assessments instantly.

### 3. Start the Patient Portal

```bash
cd patient-portal

# Install dependencies (first time only)
npm install

# Start the dev server
npm run dev
```

The patient portal will be available at:
- **App**: http://localhost:3000

### Quick Reference

| Service          | URL                    | Notes                        |
|------------------|------------------------|------------------------------|
| Patient Portal   | http://localhost:3000   | Next.js dev server           |
| Backend API      | http://localhost:8000   | FastAPI with auto-reload     |
| API Docs         | http://localhost:8000/docs | Interactive Swagger UI    |
| MinIO Console    | http://localhost:9001   | `minioadmin` / `minioadmin`  |
| PostgreSQL       | localhost:5432          | `postgres` / `postgres`      |

## How It Works

1. Patient opens the portal on their phone and starts an assessment
2. They answer questions about their surgery, symptoms, and medical history
3. They take 1-3 photos of their surgical wound using their phone camera
4. The app submits the questionnaire and images to the backend API
5. The backend processes images with MedGemma AI and returns a risk assessment
6. The patient sees their infection risk level, findings, and recommendations

## Development

### Backend

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload
```

See [backend/BACKEND_README.md](backend/BACKEND_README.md) for detailed backend documentation.

### Patient Portal

```bash
cd patient-portal
npm run dev
```

Built with Next.js 16, Tailwind CSS, shadcn/ui, and designed mobile-first as a PWA.

### Running Tests

```bash
# Backend tests
cd backend && pytest

# Backend tests with coverage
cd backend && pytest --cov=app tests/
```

## API Documentation

Once the backend is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## License

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.en)

## About

This system helps assess post-surgical infection risk by analyzing wound images and patient-reported symptoms using Google's MedGemma AI model.
