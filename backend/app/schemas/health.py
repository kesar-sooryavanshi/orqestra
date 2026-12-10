from typing import Literal, Optional

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    application: str
    version: str
    environment: str


class DependencyCheck(BaseModel):
    status: Literal["up", "down"]
    latency_ms: Optional[float] = None
    detail: Optional[str] = None


class DependenciesStatus(BaseModel):
    postgres: DependencyCheck
    redis: DependencyCheck


class ReadinessResponse(BaseModel):
    status: Literal["ready", "degraded"]
    application: str
    version: str
    dependencies: DependenciesStatus
