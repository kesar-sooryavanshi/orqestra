from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes.gateway import router as gateway_router
from app.api.routes.health import router as health_router
from app.core.config import get_settings
from app.core.logging import configure_logging
from app.database.session import close_db, init_db
from app.services.redis_service import close_redis, init_redis

logger = logging.getLogger("orqestra.app")


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    configure_logging(settings.log_level)
    logger.info("Starting ORQESTRA backend", extra={"env": settings.app_env})
    init_db(settings)
    init_redis(settings)
    try:
        yield
    finally:
        close_redis()
        close_db()
        logger.info("ORQESTRA backend shutdown complete")


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="ORQESTRA AI Infrastructure API",
        description="Phase 1 foundation API for Orqestra (LLMOps, Agent Evaluations, Intelligent AI Routing).",
        version=settings.api_version,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled backend exception: %s", type(exc).__name__)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error"},
        )

    api_prefix = f"/api/{settings.api_version}"
    app.include_router(health_router, prefix=api_prefix)
    app.include_router(gateway_router, prefix=api_prefix)

    return app


app = create_app()
