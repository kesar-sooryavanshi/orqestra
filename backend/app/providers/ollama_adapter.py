import time
from typing import Any, Optional

import httpx

from app.providers.base import (
    BaseProviderAdapter,
    NormalizedChatRequest,
    NormalizedChatResponse,
    ProviderAdapterError,
    ProviderAvailability,
)


class OllamaAdapter(BaseProviderAdapter):
    """Adapter for locally hosted Ollama models via HTTP API (no cloud API key required)."""

    provider_name = "ollama"
    display_name = "Ollama (Local)"
    requires_api_key = False

    def __init__(self, base_url: str) -> None:
        self._base_url = base_url.rstrip("/")

    def check_availability(self) -> ProviderAvailability:
        configured = bool(self._base_url)
        return ProviderAvailability(
            provider=self.provider_name,
            display_name=self.display_name,
            available=configured,
            requires_api_key=False,
            configured=configured,
            reason=None if configured else "OLLAMA_BASE_URL is not configured",
        )

    def validate_config(self) -> None:
        if not self._base_url:
            raise ProviderAdapterError(
                message="Ollama base URL is not configured.",
                error_category="missing_credentials",
                status_code=503,
            )

    async def chat_completion(self, request: NormalizedChatRequest) -> NormalizedChatResponse:
        self.validate_config()
        started = time.perf_counter()

        options: dict[str, Any] = {}
        if request.temperature is not None:
            options["temperature"] = request.temperature
        if request.max_tokens is not None:
            options["num_predict"] = request.max_tokens

        payload: dict[str, Any] = {
            "model": request.model,
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
            "stream": False,
        }
        if options:
            payload["options"] = options

        try:
            async with httpx.AsyncClient(timeout=request.timeout_seconds) as client:
                response = await client.post(f"{self._base_url}/api/chat", json=payload)
        except httpx.TimeoutException as exc:
            raise ProviderAdapterError(
                message="Ollama request timed out.",
                error_category="timeout",
                status_code=504,
            ) from exc
        except httpx.ConnectError as exc:
            raise ProviderAdapterError(
                message="Local Ollama service is unreachable.",
                error_category="unavailable",
                status_code=503,
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderAdapterError(
                message=f"Ollama HTTP error ({type(exc).__name__}).",
                error_category="provider_error",
                status_code=502,
            ) from exc

        if response.status_code >= 400:
            raise ProviderAdapterError(
                message=f"Ollama returned status {response.status_code}.",
                error_category="invalid_request" if response.status_code == 400 else "provider_error",
                status_code=400 if response.status_code == 400 else 502,
            )

        data = response.json()
        latency_ms = round((time.perf_counter() - started) * 1000, 2)

        message_obj = data.get("message") or {}
        content = message_obj.get("content") or ""
        finish_reason: Optional[str] = data.get("done_reason") or ("stop" if data.get("done") else None)

        input_tokens = data.get("prompt_eval_count")
        output_tokens = data.get("eval_count")
        total_tokens = (
            input_tokens + output_tokens
            if isinstance(input_tokens, int) and isinstance(output_tokens, int)
            else None
        )

        return NormalizedChatResponse(
            request_id=request.request_id,
            provider=self.provider_name,
            model=request.model,
            content=content,
            input_tokens=input_tokens if isinstance(input_tokens, int) else None,
            output_tokens=output_tokens if isinstance(output_tokens, int) else None,
            total_tokens=total_tokens,
            latency_ms=latency_ms,
            finish_reason=finish_reason,
        )
