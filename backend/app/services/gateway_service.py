import logging
import time
import uuid
from typing import Optional

from app.core.config import Settings
from app.database.models import GatewayRequestLog
from app.database.session import get_session_factory
from app.providers.base import (
    ChatMessagePayload,
    NormalizedChatRequest,
    ProviderAdapterError,
)
from app.providers.registry import ProviderRegistry
from app.schemas.gateway import (
    ChatCompletionRequest,
    ChatCompletionResponse,
    ModelDefinitionSchema,
    ModelsListResponse,
    ProviderStatusSchema,
)
from app.services.model_registry import ModelRegistry

logger = logging.getLogger("orqestra.gateway")


class GatewayService:
    """Coordinates Multi-LLM Gateway execution, pricing calculation, and request telemetry."""

    def __init__(
        self,
        settings: Settings,
        provider_registry: Optional[ProviderRegistry] = None,
        model_registry: Optional[ModelRegistry] = None,
    ) -> None:
        self._settings = settings
        self._providers = provider_registry or ProviderRegistry(settings)
        self._models = model_registry or ModelRegistry()

    def list_models_and_providers(self, provider_filter: Optional[str] = None) -> ModelsListResponse:
        avail_list = self._providers.list_availability()
        avail_map = {a.provider: a.available for a in avail_list}

        provider_schemas = [
            ProviderStatusSchema(
                provider=a.provider,
                display_name=a.display_name,
                available=a.available,
                requires_api_key=a.requires_api_key,
                configured=a.configured,
                reason=a.reason,
            )
            for a in avail_list
        ]

        model_schemas = [
            ModelDefinitionSchema(
                provider=m.provider,
                model_id=m.model_id,
                display_name=m.display_name,
                input_price_per_1m_usd=m.input_price_per_1m_usd,
                output_price_per_1m_usd=m.output_price_per_1m_usd,
                pricing_updated_at=m.pricing_updated_at,
                context_window=m.context_window,
                capabilities=m.capabilities,
                enabled=m.enabled,
                provider_available=avail_map.get(m.provider, False),
            )
            for m in self._models.list_models(provider=provider_filter)
        ]

        return ModelsListResponse(providers=provider_schemas, models=model_schemas)

    def _persist_request_log(
        self,
        *,
        request_id: str,
        provider: str,
        model: str,
        latency_ms: float,
        status: str,
        input_tokens: Optional[int] = None,
        output_tokens: Optional[int] = None,
        total_tokens: Optional[int] = None,
        estimated_cost_usd: Optional[float] = None,
        finish_reason: Optional[str] = None,
        error_category: Optional[str] = None,
        prompt_preview: Optional[str] = None,
    ) -> None:
        factory = get_session_factory()
        if factory is None:
            return
        try:
            with factory() as session:
                entry = GatewayRequestLog(
                    request_id=request_id,
                    provider=provider,
                    model=model,
                    latency_ms=latency_ms,
                    status=status,
                    input_tokens=input_tokens,
                    output_tokens=output_tokens,
                    total_tokens=total_tokens,
                    estimated_cost_usd=estimated_cost_usd,
                    finish_reason=finish_reason,
                    error_category=error_category,
                    prompt_preview=prompt_preview,
                )
                session.add(entry)
                session.commit()
        except Exception as exc:  # noqa: BLE001
            logger.warning("Failed to persist gateway request telemetry: %s", type(exc).__name__)

    async def chat_completion(self, payload: ChatCompletionRequest) -> ChatCompletionResponse:
        request_id = f"req_{uuid.uuid4().hex[:16]}"
        provider_key = payload.provider.strip().lower()
        model_id = payload.model.strip()
        started = time.perf_counter()

        prompt_preview: Optional[str] = None
        if self._settings.gateway_log_prompt_content and payload.messages:
            prompt_preview = payload.messages[-1].content[:500]

        try:
            adapter = self._providers.get_adapter(provider_key)
            model_def = self._models.get_model(provider_key, model_id)
            if model_def is not None and not model_def.enabled:
                raise ProviderAdapterError(
                    message=f"Model '{model_id}' for provider '{provider_key}' is disabled.",
                    error_category="invalid_request",
                    status_code=400,
                )
            if model_def is None and provider_key != "ollama":
                raise ProviderAdapterError(
                    message=f"Model '{model_id}' is not registered for provider '{provider_key}'.",
                    error_category="invalid_request",
                    status_code=400,
                )

            normalized_req = NormalizedChatRequest(
                request_id=request_id,
                provider=provider_key,
                model=model_id,
                messages=[
                    ChatMessagePayload(role=m.role, content=m.content) for m in payload.messages
                ],
                temperature=payload.temperature,
                max_tokens=payload.max_tokens,
                timeout_seconds=self._settings.gateway_request_timeout_seconds,
            )

            result = await adapter.chat_completion(normalized_req)
            estimated_cost = self._models.calculate_cost(
                provider=provider_key,
                model_id=model_id,
                input_tokens=result.input_tokens,
                output_tokens=result.output_tokens,
            )

            self._persist_request_log(
                request_id=request_id,
                provider=provider_key,
                model=model_id,
                latency_ms=result.latency_ms,
                status="success",
                input_tokens=result.input_tokens,
                output_tokens=result.output_tokens,
                total_tokens=result.total_tokens,
                estimated_cost_usd=estimated_cost,
                finish_reason=result.finish_reason,
                prompt_preview=prompt_preview,
            )

            return ChatCompletionResponse(
                request_id=result.request_id,
                provider=result.provider,
                model=result.model,
                content=result.content,
                input_tokens=result.input_tokens,
                output_tokens=result.output_tokens,
                total_tokens=result.total_tokens,
                estimated_cost=estimated_cost,
                latency_ms=result.latency_ms,
                finish_reason=result.finish_reason,
            )

        except ProviderAdapterError as exc:
            latency_ms = round((time.perf_counter() - started) * 1000, 2)
            self._persist_request_log(
                request_id=request_id,
                provider=provider_key,
                model=model_id,
                latency_ms=latency_ms,
                status="error",
                error_category=exc.error_category,
                prompt_preview=prompt_preview,
            )
            raise
