from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class ModelDefinition:
    provider: str
    model_id: str
    display_name: str
    input_price_per_1m_usd: Optional[float]
    output_price_per_1m_usd: Optional[float]
    pricing_updated_at: Optional[str]
    context_window: Optional[int]
    capabilities: list[str]
    enabled: bool = True


DEFAULT_MODELS: list[ModelDefinition] = [
    # OpenAI
    ModelDefinition(
        provider="openai",
        model_id="gpt-4o-mini",
        display_name="GPT-4o mini",
        input_price_per_1m_usd=0.15,
        output_price_per_1m_usd=0.60,
        pricing_updated_at="2026-12-01T00:00:00Z",
        context_window=128000,
        capabilities=["chat", "json_mode", "tool_calling"],
        enabled=True,
    ),
    ModelDefinition(
        provider="openai",
        model_id="gpt-4o",
        display_name="GPT-4o",
        input_price_per_1m_usd=2.50,
        output_price_per_1m_usd=10.00,
        pricing_updated_at="2026-12-01T00:00:00Z",
        context_window=128000,
        capabilities=["chat", "vision", "json_mode", "tool_calling"],
        enabled=True,
    ),
    # Anthropic Claude
    ModelDefinition(
        provider="anthropic",
        model_id="claude-3-5-haiku-latest",
        display_name="Claude 3.5 Haiku",
        input_price_per_1m_usd=0.80,
        output_price_per_1m_usd=4.00,
        pricing_updated_at="2026-12-01T00:00:00Z",
        context_window=200000,
        capabilities=["chat", "tool_calling"],
        enabled=True,
    ),
    ModelDefinition(
        provider="anthropic",
        model_id="claude-3-5-sonnet-latest",
        display_name="Claude 3.5 Sonnet",
        input_price_per_1m_usd=3.00,
        output_price_per_1m_usd=15.00,
        pricing_updated_at="2026-12-01T00:00:00Z",
        context_window=200000,
        capabilities=["chat", "vision", "tool_calling"],
        enabled=True,
    ),
    # Google Gemini
    ModelDefinition(
        provider="gemini",
        model_id="gemini-2.0-flash",
        display_name="Gemini 2.0 Flash",
        input_price_per_1m_usd=0.10,
        output_price_per_1m_usd=0.40,
        pricing_updated_at="2026-12-01T00:00:00Z",
        context_window=1048576,
        capabilities=["chat", "vision", "json_mode"],
        enabled=True,
    ),
    ModelDefinition(
        provider="gemini",
        model_id="gemini-1.5-pro",
        display_name="Gemini 1.5 Pro",
        input_price_per_1m_usd=1.25,
        output_price_per_1m_usd=5.00,
        pricing_updated_at="2026-12-01T00:00:00Z",
        context_window=2097152,
        capabilities=["chat", "vision", "json_mode"],
        enabled=True,
    ),
    # Ollama (Local — pricing is None / not applicable)
    ModelDefinition(
        provider="ollama",
        model_id="llama3.2",
        display_name="Llama 3.2 (Local)",
        input_price_per_1m_usd=None,
        output_price_per_1m_usd=None,
        pricing_updated_at=None,
        context_window=128000,
        capabilities=["chat"],
        enabled=True,
    ),
    ModelDefinition(
        provider="ollama",
        model_id="mistral",
        display_name="Mistral 7B (Local)",
        input_price_per_1m_usd=None,
        output_price_per_1m_usd=None,
        pricing_updated_at=None,
        context_window=32768,
        capabilities=["chat"],
        enabled=True,
    ),
    ModelDefinition(
        provider="ollama",
        model_id="qwen2.5-coder",
        display_name="Qwen 2.5 Coder (Local)",
        input_price_per_1m_usd=None,
        output_price_per_1m_usd=None,
        pricing_updated_at=None,
        context_window=32768,
        capabilities=["chat", "code"],
        enabled=True,
    ),
]


class ModelRegistry:
    """Configurable catalog of supported models and token pricing."""

    def __init__(self, models: Optional[list[ModelDefinition]] = None) -> None:
        items = models if models is not None else DEFAULT_MODELS
        self._models: dict[tuple[str, str], ModelDefinition] = {
            (m.provider.lower(), m.model_id): m for m in items
        }

    def list_models(self, provider: Optional[str] = None) -> list[ModelDefinition]:
        items = list(self._models.values())
        if provider:
            target = provider.strip().lower()
            items = [m for m in items if m.provider.lower() == target]
        return items

    def get_model(self, provider: str, model_id: str) -> Optional[ModelDefinition]:
        return self._models.get((provider.strip().lower(), model_id.strip()))

    def calculate_cost(
        self,
        provider: str,
        model_id: str,
        input_tokens: Optional[int],
        output_tokens: Optional[int],
    ) -> Optional[float]:
        """Calculate USD cost only when both token counts and pricing are known."""
        if input_tokens is None or output_tokens is None:
            return None
        model = self.get_model(provider, model_id)
        if model is None:
            return None
        if model.input_price_per_1m_usd is None or model.output_price_per_1m_usd is None:
            return None
        cost = (input_tokens / 1_000_000) * model.input_price_per_1m_usd + (
            output_tokens / 1_000_000
        ) * model.output_price_per_1m_usd
        return round(cost, 8)
