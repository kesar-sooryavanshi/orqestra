from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse, ReadinessResponse
from app.services.health_service import get_liveness_status, get_readiness_status

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", response_model=HealthResponse, summary="Application liveness check")
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return get_liveness_status(settings)


@router.get(
    "/ready",
    response_model=ReadinessResponse,
    summary="Dependency readiness check (PostgreSQL & Redis)",
)
def readiness_check(settings: Settings = Depends(get_settings)) -> JSONResponse:
    all_ready, payload = get_readiness_status(settings)
    http_status = status.HTTP_200_OK if all_ready else status.HTTP_503_SERVICE_UNAVAILABLE
    return JSONResponse(status_code=http_status, content=payload.model_dump())
