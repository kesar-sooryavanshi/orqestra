from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import Settings
from app.database.base import Base
from app.database.models import GatewayRequestLog
from app.main import app
from app.providers.anthropic_adapter import AnthropicAdapter
from app.providers.base import ChatMessagePayload, NormalizedChatRequest, ProviderAdapterError
from app.providers.gemini_adapter import GeminiAdapter
from app.providers.ollama_adapter import OllamaAdapter
from app.providers.openai_adapter import OpenAIAdapter
from app.services.gateway_service import GatewayService
from app.services.model_registry import ModelRegistry


def _make_litellm_response(
    content: str = "Mocked response",
    prompt_tokens: int | None = 12,
    completion_tokens: int | None = 8,
    total_tokens: int | None = 20,
    finish_reason: str | None = "stop",
):
    usage = (
        SimpleNamespace(
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=total_tokens,
        )
        if (prompt_tokens is not None or completion_tokens is not None or total_tokens is not None)
        else None
    )
    return SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=content), finish_reason=finish_reason)],
        usage=usage,
    )


def test_models_endpoint_never_exposes_api_keys() -> None:
    secret_settings = Settings(
        OPENAI_API_KEY="sk-secret-do-not-leak",
        ANTHROPIC_API_KEY=None,
        GEMINI_API_KEY=None,
    )
    with patch("app.api.routes.gateway.get_settings", return_value=secret_settings):
        app.dependency_overrides.clear()
        from app.api.routes.gateway import get_gateway_service

        app.dependency_overrides[get_gateway_service] = lambda: GatewayService(settings=secret_settings)
        with TestClient(app) as client:
            res = client.get("/api/v1/models")
        app.dependency_overrides.clear()

    assert res.status_code == 200
    raw_text = res.text
    assert "sk-secret-do-not-leak" not in raw_text
    body = res.json()
    providers = {p["provider"]: p for p in body["providers"]}
    assert providers["openai"]["available"] is True
    assert providers["anthropic"]["available"] is False
    assert providers["ollama"]["available"] is True
    assert providers["ollama"]["requires_api_key"] is False


@pytest.mark.anyio
async def test_cloud_adapters_normalize_responses_and_missing_keys() -> None:
    req = NormalizedChatRequest(
        request_id="req_test_1",
        provider="openai",
        model="gpt-4o-mini",
        messages=[ChatMessagePayload(role="user", content="Hello")],
    )

    # Missing credentials check
    missing_openai = OpenAIAdapter(api_key=None)
    with pytest.raises(ProviderAdapterError) as exc_info:
        await missing_openai.chat_completion(req)
    assert exc_info.value.error_category == "missing_credentials"
    assert exc_info.value.status_code == 503

    # Mocked LiteLLM calls for OpenAI, Anthropic, Gemini
    mock_resp = _make_litellm_response(content="Hello from adapter", prompt_tokens=10, completion_tokens=5, total_tokens=15)
    with patch("app.providers.litellm_adapter.litellm.acompletion", new=AsyncMock(return_value=mock_resp)):
        for adapter, model_name in [
            (OpenAIAdapter(api_key="sk-test"), "gpt-4o-mini"),
            (AnthropicAdapter(api_key="ak-test"), "claude-3-5-haiku-latest"),
            (GeminiAdapter(api_key="gk-test"), "gemini-2.0-flash"),
        ]:
            res = await adapter.chat_completion(
                NormalizedChatRequest(
                    request_id="req_test_2",
                    provider=adapter.provider_name,
                    model=model_name,
                    messages=[ChatMessagePayload(role="user", content="Hi")],
                )
            )
            assert res.provider == adapter.provider_name
            assert res.content == "Hello from adapter"
            assert res.input_tokens == 10
            assert res.output_tokens == 5
            assert res.total_tokens == 15
            assert res.finish_reason == "stop"


@pytest.mark.anyio
async def test_ollama_adapter_without_api_key_and_timeout_handling() -> None:
    adapter = OllamaAdapter(base_url="http://localhost:11434")
    assert adapter.check_availability().available is True
    assert adapter.check_availability().requires_api_key is False

    req = NormalizedChatRequest(
        request_id="req_ollama_1",
        provider="ollama",
        model="llama3.2",
        messages=[ChatMessagePayload(role="user", content="Ping")],
    )

    mock_http_response = MagicMock()
    mock_http_response.status_code = 200
    mock_http_response.json.return_value = {
        "message": {"role": "assistant", "content": "Local pong"},
        "done": True,
        "done_reason": "stop",
        "prompt_eval_count": 14,
        "eval_count": 6,
    }

    with patch("httpx.AsyncClient.post", new=AsyncMock(return_value=mock_http_response)):
        res = await adapter.chat_completion(req)
        assert res.content == "Local pong"
        assert res.input_tokens == 14
        assert res.output_tokens == 6
        assert res.total_tokens == 20

    with patch("httpx.AsyncClient.post", new=AsyncMock(side_effect=httpx.ReadTimeout("timed out"))):
        with pytest.raises(ProviderAdapterError) as exc_info:
            await adapter.chat_completion(req)
        assert exc_info.value.error_category == "timeout"
        assert exc_info.value.status_code == 504


def test_unified_gateway_endpoint_cost_tokens_and_db_logging() -> None:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

    settings = Settings(OPENAI_API_KEY="sk-test-key", GATEWAY_LOG_PROMPT_CONTENT=False)
    from app.api.routes.gateway import get_gateway_service

    app.dependency_overrides[get_gateway_service] = lambda: GatewayService(settings=settings)

    mock_resp = _make_litellm_response(
        content="Normalized OpenAI answer",
        prompt_tokens=1000,
        completion_tokens=500,
        total_tokens=1500,
        finish_reason="stop",
    )

    with (
        patch("app.services.gateway_service.get_session_factory", return_value=TestSession),
        patch("app.providers.litellm_adapter.litellm.acompletion", new=AsyncMock(return_value=mock_resp)),
        TestClient(app) as client,
    ):
        res = client.post(
            "/api/v1/chat/completions",
            json={
                "provider": "openai",
                "model": "gpt-4o-mini",
                "messages": [{"role": "user", "content": "Sensitive prompt text"}],
                "temperature": 0.2,
                "max_tokens": 128,
            },
        )

    app.dependency_overrides.clear()

    assert res.status_code == 200
    body = res.json()
    assert body["provider"] == "openai"
    assert body["model"] == "gpt-4o-mini"
    assert body["content"] == "Normalized OpenAI answer"
    assert body["input_tokens"] == 1000
    assert body["output_tokens"] == 500
    assert body["total_tokens"] == 1500
    # gpt-4o-mini: (1000/1M)*0.15 + (500/1M)*0.60 = 0.00015 + 0.0003 = 0.00045
    assert body["estimated_cost"] == pytest.approx(0.00045)
    assert body["finish_reason"] == "stop"
    assert body["request_id"].startswith("req_")

    with TestSession() as session:
        logs = session.execute(select(GatewayRequestLog)).scalars().all()
        assert len(logs) == 1
        assert logs[0].request_id == body["request_id"]
        assert logs[0].status == "success"
        assert logs[0].total_tokens == 1500
        assert logs[0].prompt_preview is None  # Privacy-conscious default


def test_unified_gateway_omits_missing_tokens_and_handles_failures() -> None:
    settings = Settings(OPENAI_API_KEY="sk-test-key")
    from app.api.routes.gateway import get_gateway_service

    app.dependency_overrides[get_gateway_service] = lambda: GatewayService(settings=settings)

    # Provider omits token usage -> must remain None, cost must remain None
    no_usage_resp = _make_litellm_response(
        content="Answer without usage",
        prompt_tokens=None,
        completion_tokens=None,
        total_tokens=None,
    )

    with (
        patch("app.providers.litellm_adapter.litellm.acompletion", new=AsyncMock(return_value=no_usage_resp)),
        TestClient(app) as client,
    ):
        ok_res = client.post(
            "/api/v1/chat/completions",
            json={
                "provider": "openai",
                "model": "gpt-4o-mini",
                "messages": [{"role": "user", "content": "Hello"}],
            },
        )
        bad_provider = client.post(
            "/api/v1/chat/completions",
            json={
                "provider": "unknown_provider",
                "model": "some-model",
                "messages": [{"role": "user", "content": "Hello"}],
            },
        )

    app.dependency_overrides.clear()

    assert ok_res.status_code == 200
    assert ok_res.json()["input_tokens"] is None
    assert ok_res.json()["estimated_cost"] is None

    assert bad_provider.status_code == 400
    assert bad_provider.json()["error_category"] == "invalid_request"


def test_model_registry_pricing_returns_none_for_missing_pricing() -> None:
    registry = ModelRegistry()
    assert registry.calculate_cost("ollama", "llama3.2", 100, 50) is None
    assert registry.calculate_cost("openai", "gpt-4o-mini", None, 50) is None
