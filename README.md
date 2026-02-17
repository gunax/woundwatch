# MedGemma SSI Risk Assessment System

AI-powered Surgical Site Infection (SSI) risk assessment system for the [MedGemma Impact Challenge](https://www.kaggle.com/competitions/med-gemma-impact-challenge/overview).

## 🏗️ Architecture

This is a monorepo containing three main components:

```
medgemma/
├── backend/              # FastAPI backend with MedGemma AI model
├── patient-portal/       # Patient-facing web app for wound photo submission
├── clinical-dashboard/   # Clinical dashboard for healthcare providers
└── shared/              # Shared types, utilities, and configurations
```

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Python 3.11+ (for backend development)
- Node.js 18+ (for frontend development)
- GPU with CUDA support (recommended for production)

### Development Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd medgemma
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start all services**
   ```bash
   docker-compose up -d
   ```

4. **Access the applications**
   - Backend API: http://localhost:8000
   - Patient Portal: http://localhost:3000
   - Clinical Dashboard: http://localhost:3001
   - MinIO Console: http://localhost:9001

## 📦 Services

### Backend (`/backend`)
FastAPI-based REST API that processes wound images using MedGemma 1.5 4B model.

- **Tech**: FastAPI, SQLAlchemy, PyTorch, HuggingFace Transformers
- **Features**: Async processing, S3 storage, PostgreSQL database
- **Docs**: See [backend/README.md](backend/README.md)

### Patient Portal (`/patient-portal`)
Web application for patients to submit wound photos and questionnaires.

- **Tech**: Next.js, React, TypeScript
- **Features**: Photo upload, questionnaire forms, assessment status tracking

### Clinical Dashboard (`/clinical-dashboard`)
Dashboard for healthcare providers to review assessments and patient data.

- **Tech**: Next.js, React, TypeScript
- **Features**: Assessment review, risk visualization, clinical notes

### Shared (`/shared`)
Shared TypeScript types, API clients, and utilities used across frontends.

## 🛠️ Development

### Backend Development
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # or `.venv\Scripts\activate` on Windows
pip install -r requirements.txt -r requirements-dev.txt
uvicorn app.main:app --reload
```

### Frontend Development
```bash
cd patient-portal  # or clinical-dashboard
npm install
npm run dev
```

## 🧪 Testing

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd patient-portal
npm test
```

## 📝 API Documentation

Once the backend is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 🚢 Deployment

See individual service READMEs for deployment instructions:
- [Backend Deployment](backend/README.md#deployment)
- Patient Portal Deployment (TBD)
- Clinical Dashboard Deployment (TBD)

## 📄 License

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.en)

## 🤝 Contributing

This project is being developed for the MedGemma Impact Challenge.

## 🏥 About

This system helps assess post-surgical infection risk by analyzing wound images and patient-reported symptoms using Google's MedGemma AI model.