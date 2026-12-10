# ORQESTRA — Phase 1 Architecture

## System Boundaries

1. **Frontend (`frontend/`)**: Pure browser SPA communicating with the backend exclusively via HTTP/JSON (`VITE_API_BASE_URL`). No database or Redis credentials are ever exposed to the frontend.
2. **Backend (`backend/`)**: Stateless FastAPI service exposing versioned REST endpoints under `/api/v1`. Manages SQLAlchemy connection pooling to PostgreSQL and Redis client lifecycle.
3. **Infrastructure (`infrastructure/`)**: Docker Compose runs PostgreSQL 16 and Redis 7 locally with named volumes and container health checks.

## Phase 1 API Contracts

### `GET /api/v1/health`
Liveness check returning:
- `status`: `"ok"`
- `application`: `"ORQESTRA"`
- `version`: `"v1"`
- `environment`: active `APP_ENV`

### `GET /api/v1/health/ready`
Readiness check verifying PostgreSQL (`SELECT 1`) and Redis (`PING`):
- Returns `200 OK` with `"status": "ready"` when both dependencies are reachable.
- Returns `503 Service Unavailable` with `"status": "degraded"` and per-dependency status (`"up"` / `"down"`) when either dependency is unavailable.
