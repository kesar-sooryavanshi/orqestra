# ORQESTRA

**Route Smarter. Evaluate Better. Scale Faster.**

ORQESTRA is an enterprise AI Infrastructure, LLMOps, and Agent Intelligence platform designed to route, evaluate, observe, and scale LLM workloads across OpenAI, Anthropic, Google Gemini, and locally hosted models (via Ollama).

> **Current Phase:** Phase 1 — Foundation & Infrastructure

---

## Problem Statement

Modern AI engineering teams struggle with fragmented LLM tooling: separate gateways for routing, ad-hoc scripts for agent evaluations, disconnected observability, and inconsistent cost attribution. ORQESTRA unifies these capabilities into a single, reliable infrastructure plane.

## Core Modules

| Module | Status | Description |
| --- | --- | --- |
| **Overview** | Active (Phase 1) | Live backend, PostgreSQL, and Redis health monitoring |
| **Settings & Design System** | Active (Phase 1) | White-first Day theme, Midnight Night theme, System mode |
| **Playground** | Planned (Post-Phase 1) | Interactive multi-provider prompt sandbox |
| **Model Router** | Planned (Post-Phase 1) | Policy-driven routing, fallbacks, and latency/cost optimization |
| **Model Arena** | Planned (Post-Phase 1) | Side-by-side output comparison and preference scoring |
| **Agent Evaluations** | Planned (Post-Phase 1) | Automated agent test suites and regression assertions |
| **Observability** | Planned (Post-Phase 1) | Distributed traces, spans, and execution logs |
| **Cost Analytics** | Planned (Post-Phase 1) | Token attribution and budget controls |
| **Prompt Registry** | Planned (Post-Phase 1) | Versioned prompt templates and release environments |
| **Experiments** | Planned (Post-Phase 1) | Controlled A/B routing and prompt ablations |

## Architecture

- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Lucide React, Fetch API.
- **Backend (`backend/`)**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, psycopg3, redis-py, Uvicorn.
- **Infrastructure (`infrastructure/`)**: Docker Compose managing PostgreSQL 16 and Redis 7 with persistent volumes and health checks.

See [docs/architecture.md](docs/architecture.md) for API contracts and system boundaries.

## Folder Structure

```text
orqestra/
  frontend/
    src/
      assets/
      components/
        ui/
        navigation/
        dashboard/
      layouts/
      pages/
      hooks/
      services/
      themes/
      types/
      utils/
      App.tsx
      main.tsx
  backend/
    app/
      api/routes/
      core/
      database/
      services/
      schemas/
      main.py
    alembic/
    tests/
    requirements.txt
  infrastructure/
    docker-compose.yml
  docs/
  tests/
  .env.example
  .gitignore
  README.md
```

## Prerequisites

- Node.js 20+ and npm
- Python 3.12+
- Docker & Docker Compose (for PostgreSQL and Redis)

## Environment Configuration

Copy `.env.example` to `.env` at the repository root:

```bash
cp .env.example .env
```

Never commit `.env` or expose infrastructure credentials to the frontend.

## Docker Infrastructure

Start PostgreSQL and Redis:

```bash
docker compose -f infrastructure/docker-compose.yml --env-file .env up -d
```

Stop infrastructure services:

```bash
docker compose -f infrastructure/docker-compose.yml down
```

## Backend Startup

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Swagger UI is available at `http://localhost:8000/docs`.

## Frontend Startup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

## Testing Instructions

### Backend Tests
```bash
cd backend
pytest -v
```

### Frontend Tests
```bash
cd frontend
npm test
```

## Future Roadmap

- **Phase 2**: Model Provider Abstraction (OpenAI, Anthropic, Gemini, Ollama) & Playground
- **Phase 3**: Intelligent Model Router, Fallback Policies & Cost Analytics
- **Phase 4**: Observability Tracing, Prompt Registry & Agent Evaluations
