import time

from app.core.config import Settings
from app.database.session import check_postgres_health
from app.schemas.health import DependenciesStatus, DependencyCheck, HealthResponse, ReadinessResponse
from app.services.redis_service import check_redis_health


def get_liveness_status(settings: Settings) -> HealthResponse:
    return HealthResponse(
        status="ok",
        application=settings.app_name,
        version=settings.api_version,
        environment=settings.app_env,
    )


def get_readiness_status(settings: Settings) -> tuple[bool, ReadinessResponse]:
    pg_start = time.perf_counter()
    pg_ok, pg_err = check_postgres_health()
    pg_latency = round((time.perf_counter() - pg_start) * 1000, 2)

    rd_start = time.perf_counter()
    rd_ok, rd_err = check_redis_health()
    rd_latency = round((time.perf_counter() - rd_start) * 1000, 2)

    all_ready = pg_ok and rd_ok

    response = ReadinessResponse(
        status="ready" if all_ready else "degraded",
        application=settings.app_name,
        version=settings.api_version,
        dependencies=DependenciesStatus(
            postgres=DependencyCheck(
                status="up" if pg_ok else "down",
                latency_ms=pg_latency if pg_ok else None,
                detail=None if pg_ok else pg_err,
            ),
            redis=DependencyCheck(
                status="up" if rd_ok else "down",
                latency_ms=rd_latency if rd_ok else None,
                detail=None if rd_ok else rd_err,
            ),
        ),
    )
    return all_ready, response
