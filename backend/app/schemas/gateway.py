from typing import Literal, Optional

from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str = Field(..., min_length=1)


class ChatCompletionRequest(BaseModel):
    provider: str = Field(..., min_length=1, description="Target provider (openai, anthropic, gemini, ollama)")
    model: str = Field(..., min_length=1, description="Model identifier within the provider")
    messages: list[ChatMessage] = Field(..., min_length=1)
    temperature: Optional[float] = Field(default=None, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(default=None, ge=1, le=32768)


class ChatCompletionResponse(BaseModel):
    request_id: str
    provider: str
    model: str
    content: str
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None
    total_tokens: Optional[int] = None
    estimated_cost: Optional[float] = None
    latency_ms: float
    finish_reason: Optional[str] = None


class ProviderStatusSchema(BaseModel):
    provider: str
    display_name: str
    available: bool
    requires_api_key: bool
    configured: bool
    reason: Optional[str] = None


class ModelDefinitionSchema(BaseModel):
    provider: str
    model_id: str
    display_name: str
    input_price_per_1m_usd: Optional[float] = None
    output_price_per_1m_usd: Optional[float] = None
    pricing_updated_at: Optional[str] = None
    context_window: Optional[int] = None
    capabilities: list[str]
    enabled: bool
    provider_available: bool


class ModelsListResponse(BaseModel):
    providers: list[ProviderStatusSchema]
    models: list[ModelDefinitionSchema]
