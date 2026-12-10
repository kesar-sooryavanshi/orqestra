from app.providers.litellm_adapter import LiteLLMCloudAdapter


class AnthropicAdapter(LiteLLMCloudAdapter):
    provider_name = "anthropic"
    display_name = "Anthropic Claude"
    litellm_prefix = "anthropic"
