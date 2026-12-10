# ORQESTRA

**Route Smarter. Evaluate Better. Scale Faster.**

ORQESTRA is an enterprise AI Infrastructure, LLMOps, and Agent Intelligence platform designed to route, evaluate, observe, and scale LLM workloads across OpenAI, Anthropic, Google Gemini, and locally hosted models (via Ollama).

> **Current Phase:** Phase 4 — Multi-LLM Gateway Implementation (built on Phase 1 Foundation)

---

## Problem Statement

Modern AI engineering teams struggle with fragmented LLM tooling: separate gateways for routing, ad-hoc scripts for agent evaluations, disconnected observability, and inconsistent cost attribution. ORQESTRA unifies these capabilities into a single, reliable infrastructure plane.

## Core Modules

| Module | Status | Description |
| --- | --- | --- |
| **Overview** | Active (Phase 1) | Live backend, PostgreSQL, and Redis health monitoring |
| **Settings & Design System** | Active (Phase 1) | White-first Day theme, Midnight Night theme, System mode |
| **Playground** | Active (Phase 4) | Interactive multi-provider prompt execution via `/api/v1/chat/completions` |
| **Model Arena** | Active (Phase 4) | Side-by-side live gateway comparison across providers |
| **Model Router** | Planned (Future Phase) | Policy-driven routing, fallbacks, and latency/cost optimization |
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

## Multi-LLM Gateway (Phase 4)

### Gateway Architecture
- **Provider Abstraction (`backend/app/providers/`)**: Independent adapters (`OpenAIAdapter`, `AnthropicAdapter`, `GeminiAdapter`, `OllamaAdapter`) implementing `BaseProviderAdapter` with isolated error normalization, timeout handling, and availability checks.
- **Model Registry (`backend/app/services/model_registry.py`)**: Stores provider, model ID, display name, timestamped configurable input/output pricing (when applicable), context window, capabilities, and enabled status.
- **Telemetry (`backend/app/database/models.py`)**: Logs request ID, provider, model, timestamp, latency, status, token usage, estimated cost, and error category to PostgreSQL (`gateway_requests`). Prompt content logging is disabled by default (`GATEWAY_LOG_PROMPT_CONTENT=false`).

### Supported Providers & Environment Variables
- `OPENAI_API_KEY` — OpenAI (`gpt-4o-mini`, `gpt-4o`)
- `ANTHROPIC_API_KEY` — Anthropic Claude (`claude-3-5-haiku-latest`, `claude-3-5-sonnet-latest`)
- `GEMINI_API_KEY` — Google Gemini (`gemini-2.0-flash`, `gemini-1.5-pro`)
- `OLLAMA_BASE_URL` — Local Ollama (default `http://localhost:11434`, no cloud API key required)

### Gateway API Endpoints

- `GET /api/v1/providers` — Non-sensitive provider configuration & availability status
- `GET /api/v1/models` — Registered models and provider availability
- `POST /api/v1/chat/completions` — Unified normalized chat completions endpoint

#### Example Request
```json
{
  "provider": "openai",
  "model": "gpt-4o-mini",
  "messages": [
    { "role": "system", "content": "You are a concise assistant." },
    { "role": "user", "content": "Explain circuit breakers in one sentence." }
  ],
  "temperature": 0.2,
  "max_tokens": 128
}
```

#### Example Response
```json
{
  "request_id": "req_a1b2c3d4e5f67890",
  "provider": "openai",
  "model": "gpt-4o-mini",
  "content": "A circuit breaker stops cascading failures by halting calls to a failing dependency until it recovers.",
  "input_tokens": 24,
  "output_tokens": 18,
  "total_tokens": 42,
  "estimated_cost": 0.0000144,
  "latency_ms": 312.4,
  "finish_reason": "stop"
}
```

### Local Ollama Setup
1. Install Ollama from https://ollama.com and start the local server (`ollama serve`).
2. Pull a model (e.g., `ollama pull llama3.2`).
3. Ensure `OLLAMA_BASE_URL=http://localhost:11434` is set in `.env`. No cloud API key is required.

### Current Limitations
- Streaming responses (SSE) are not yet implemented in Phase 4.
- Intelligent routing, automatic model selection, and agent evaluations are reserved for subsequent phases.

## Future Roadmap

- **Phase 2**: Model Provider Abstraction (OpenAI, Anthropic, Gemini, Ollama) & Playground
- **Phase 3**: Intelligent Model Router, Fallback Policies & Cost Analytics
- **Phase 4**: Observability Tracing, Prompt Registry & Agent Evaluations
