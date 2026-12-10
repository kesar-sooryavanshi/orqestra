from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Literal, Optional


ErrorCategory = Literal[
    "missing_credentials",
    "invalid_request",
    "timeout",
    "authentication_error",
    "rate_limit",
    "provider_error",
    "unavailable",
]


class ProviderAdapterError(Exception):
    """Normalized error raised by any provider adapter without leaking credentials."""

    def __init__(
        self,
        message: str,
        error_category: ErrorCategory,
        status_code: int = 502,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.error_category = error_category
        self.status_code = status_code


@dataclass(frozen=True)
class ChatMessagePayload:
    role: Literal["system", "user", "assistant"]
    content: str


@dataclass(frozen=True)
class NormalizedChatRequest:
    request_id: str
    provider: str
    model: str
    messages: list[ChatMessagePayload]
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    timeout_seconds: float = 30.0


@dataclass(frozen=True)
class NormalizedChatResponse:
    request_id: str
    provider: str
    model: str
    content: str
    input_tokens: Optional[int]
    output_tokens: Optional[int]
    total_tokens: Optional[int]
    latency_ms: float
    finish_reason: Optional[str]


@dataclass(frozen=True)
class ProviderAvailability:
    provider: str
    display_name: str
    available: bool
    requires_api_key: bool
    configured: bool
    reason: Optional[str] = None


class BaseProviderAdapter(ABC):
    """Abstract contract for all ORQESTRA LLM provider adapters."""

    provider_name: str
    display_name: str
    requires_api_key: bool

    @abstractmethod
    def check_availability(self) -> ProviderAvailability:
        """Return non-sensitive availability & configuration status."""

    @abstractmethod
    def validate_config(self) -> None:
        """Raise ProviderAdapterError if required configuration/credentials are missing."""

    @abstractmethod
    async def chat_completion(self, request: NormalizedChatRequest) -> NormalizedChatResponse:
        """Execute a normalized chat completion request."""
