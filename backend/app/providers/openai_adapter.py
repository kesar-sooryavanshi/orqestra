from app.providers.litellm_adapter import LiteLLMCloudAdapter


class OpenAIAdapter(LiteLLMCloudAdapter):
    provider_name = "openai"
    display_name = "OpenAI"
    litellm_prefix = "openai"
