from app.core.config import Settings
from app.providers.anthropic_adapter import AnthropicAdapter
from app.providers.base import BaseProviderAdapter, ProviderAdapterError, ProviderAvailability
from app.providers.gemini_adapter import GeminiAdapter
from app.providers.ollama_adapter import OllamaAdapter
from app.providers.openai_adapter import OpenAIAdapter


class ProviderRegistry:
    """Registry holding independent adapters for all supported LLM providers."""

    def __init__(self, settings: Settings) -> None:
        self._adapters: dict[str, BaseProviderAdapter] = {
            "openai": OpenAIAdapter(api_key=settings.openai_api_key),
            "anthropic": AnthropicAdapter(api_key=settings.anthropic_api_key),
            "gemini": GeminiAdapter(api_key=settings.gemini_api_key),
            "ollama": OllamaAdapter(base_url=settings.ollama_base_url),
        }

    def get_adapter(self, provider: str) -> BaseProviderAdapter:
        key = provider.strip().lower()
        adapter = self._adapters.get(key)
        if adapter is None:
            raise ProviderAdapterError(
                message=f"Unsupported provider '{provider}'.",
                error_category="invalid_request",
                status_code=400,
            )
        return adapter

    def list_availability(self) -> list[ProviderAvailability]:
        return [adapter.check_availability() for adapter in self._adapters.values()]
