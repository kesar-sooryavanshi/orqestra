from app.providers.litellm_adapter import LiteLLMCloudAdapter


class GeminiAdapter(LiteLLMCloudAdapter):
    provider_name = "gemini"
    display_name = "Google Gemini"
    litellm_prefix = "gemini"
