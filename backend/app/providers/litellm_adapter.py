import time
from typing import Any, Optional

import litellm

from app.providers.base import (
    BaseProviderAdapter,
    NormalizedChatRequest,
    NormalizedChatResponse,
    ProviderAdapterError,
    ProviderAvailability,
)


class LiteLLMCloudAdapter(BaseProviderAdapter):
    """Shared LiteLLM-backed adapter for cloud providers (OpenAI, Anthropic, Gemini)."""

    requires_api_key = True
    litellm_prefix: str

    def __init__(self, api_key: Optional[str]) -> None:
        self._api_key = api_key.strip() if api_key and api_key.strip() else None

    def check_availability(self) -> ProviderAvailability:
        configured = self._api_key is not None
        return ProviderAvailability(
            provider=self.provider_name,
            display_name=self.display_name,
            available=configured,
            requires_api_key=True,
            configured=configured,
            reason=None if configured else f"Missing {self.provider_name.upper()} API key in backend environment",
        )

    def validate_config(self) -> None:
        if self._api_key is None:
            raise ProviderAdapterError(
                message=f"{self.display_name} credentials are not configured on the backend.",
                error_category="missing_credentials",
                status_code=503,
            )

    def _format_model(self, model: str) -> str:
        if "/" in model:
            return model
        return f"{self.litellm_prefix}/{model}"

    def _normalize_exception(self, exc: Exception) -> ProviderAdapterError:
        exc_name = type(exc).__name__.lower()
        if "timeout" in exc_name or isinstance(exc, TimeoutError):
            return ProviderAdapterError(
                message=f"{self.display_name} request timed out.",
                error_category="timeout",
                status_code=504,
            )
        if "authentication" in exc_name or "permission" in exc_name:
            return ProviderAdapterError(
                message=f"{self.display_name} authentication failed.",
                error_category="authentication_error",
                status_code=401,
            )
        if "ratelimit" in exc_name:
            return ProviderAdapterError(
                message=f"{self.display_name} rate limit exceeded.",
                error_category="rate_limit",
                status_code=429,
            )
        if "badrequest" in exc_name or "invalidrequest" in exc_name:
            return ProviderAdapterError(
                message=f"Invalid request for {self.display_name}.",
                error_category="invalid_request",
                status_code=400,
            )
        return ProviderAdapterError(
            message=f"{self.display_name} provider error ({type(exc).__name__}).",
            error_category="provider_error",
            status_code=502,
        )

    async def chat_completion(self, request: NormalizedChatRequest) -> NormalizedChatResponse:
        self.validate_config()
        started = time.perf_counter()

        kwargs: dict[str, Any] = {
            "model": self._format_model(request.model),
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
            "api_key": self._api_key,
            "timeout": request.timeout_seconds,
        }
        if request.temperature is not None:
            kwargs["temperature"] = request.temperature
        if request.max_tokens is not None:
            kwargs["max_tokens"] = request.max_tokens

        try:
            raw = await litellm.acompletion(**kwargs)
        except ProviderAdapterError:
            raise
        except Exception as exc:  # noqa: BLE001
            raise self._normalize_exception(exc) from exc

        latency_ms = round((time.perf_counter() - started) * 1000, 2)

        choices = getattr(raw, "choices", None) or []
        first_choice = choices[0] if choices else None
        message_obj = getattr(first_choice, "message", None)
        content = getattr(message_obj, "content", None) or ""
        finish_reason = getattr(first_choice, "finish_reason", None)

        usage = getattr(raw, "usage", None)
        input_tokens = getattr(usage, "prompt_tokens", None) if usage else None
        output_tokens = getattr(usage, "completion_tokens", None) if usage else None
        total_tokens = getattr(usage, "total_tokens", None) if usage else None

        if total_tokens is None and input_tokens is not None and output_tokens is not None:
            total_tokens = input_tokens + output_tokens

        return NormalizedChatResponse(
            request_id=request.request_id,
            provider=self.provider_name,
            model=request.model,
            content=content,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            total_tokens=total_tokens,
            latency_ms=latency_ms,
            finish_reason=finish_reason,
        )
