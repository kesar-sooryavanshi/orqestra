from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint_returns_ok() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["application"] == "ORQESTRA"
    assert body["version"] == "v1"
    assert "password" not in str(body).lower()


def test_readiness_endpoint_ready_when_dependencies_up() -> None:
    with (
        patch("app.services.health_service.check_postgres_health", return_value=(True, None)),
        patch("app.services.health_service.check_redis_health", return_value=(True, None)),
        TestClient(app) as client,
    ):
        response = client.get("/api/v1/health/ready")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ready"
    assert body["dependencies"]["postgres"]["status"] == "up"
    assert body["dependencies"]["redis"]["status"] == "up"


def test_readiness_endpoint_returns_503_when_postgres_down() -> None:
    with (
        patch(
            "app.services.health_service.check_postgres_health",
            return_value=(False, "OperationalError"),
        ),
        patch("app.services.health_service.check_redis_health", return_value=(True, None)),
        TestClient(app) as client,
    ):
        response = client.get("/api/v1/health/ready")

    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "degraded"
    assert body["dependencies"]["postgres"]["status"] == "down"
    assert body["dependencies"]["postgres"]["detail"] == "OperationalError"
    assert body["dependencies"]["redis"]["status"] == "up"


def test_readiness_endpoint_returns_503_when_redis_down() -> None:
    with (
        patch("app.services.health_service.check_postgres_health", return_value=(True, None)),
        patch(
            "app.services.health_service.check_redis_health",
            return_value=(False, "ConnectionError"),
        ),
        TestClient(app) as client,
    ):
        response = client.get("/api/v1/health/ready")

    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "degraded"
    assert body["dependencies"]["postgres"]["status"] == "up"
    assert body["dependencies"]["redis"]["status"] == "down"
    assert body["dependencies"]["redis"]["detail"] == "ConnectionError"
