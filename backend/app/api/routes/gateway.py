from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.providers.base import ProviderAdapterError
from app.schemas.gateway import (
    ChatCompletionRequest,
    ChatCompletionResponse,
    ModelsListResponse,
    ProviderStatusSchema,
)
from app.services.gateway_service import GatewayService

router = APIRouter(tags=["Gateway"])


def get_gateway_service(settings: Settings = Depends(get_settings)) -> GatewayService:
    return GatewayService(settings=settings)


@router.get("/providers", response_model=list[ProviderStatusSchema], summary="List provider availability")
def list_providers(service: GatewayService = Depends(get_gateway_service)) -> list[ProviderStatusSchema]:
    return service.list_models_and_providers().providers


@router.get("/models", response_model=ModelsListResponse, summary="List registered models and provider status")
def list_models(
    provider: Optional[str] = Query(default=None, description="Optional provider filter"),
    service: GatewayService = Depends(get_gateway_service),
) -> ModelsListResponse:
    return service.list_models_and_providers(provider_filter=provider)


@router.post(
    "/chat/completions",
    response_model=ChatCompletionResponse,
    summary="Unified Multi-LLM chat completions endpoint",
)
async def create_chat_completion(
    payload: ChatCompletionRequest,
    service: GatewayService = Depends(get_gateway_service),
) -> ChatCompletionResponse | JSONResponse:
    try:
        return await service.chat_completion(payload)
    except ProviderAdapterError as exc:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": exc.message,
                "error_category": exc.error_category,
            },
        )
