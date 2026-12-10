export interface ProviderStatus {
  provider: string;
  display_name: string;
  available: boolean;
  requires_api_key: boolean;
  configured: boolean;
  reason?: string | null;
}

export interface ModelDefinition {
  provider: string;
  model_id: string;
  display_name: string;
  input_price_per_1m_usd?: number | null;
  output_price_per_1m_usd?: number | null;
  pricing_updated_at?: string | null;
  context_window?: number | null;
  capabilities: string[];
  enabled: boolean;
  provider_available: boolean;
}

export interface ModelsListResponse {
  providers: ProviderStatus[];
  models: ModelDefinition[];
}

export interface ChatMessageInput {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionRequest {
  provider: string;
  model: string;
  messages: ChatMessageInput[];
  temperature?: number;
  max_tokens?: number;
}

export interface ChatCompletionResponse {
  request_id: string;
  provider: string;
  model: string;
  content: string;
  input_tokens?: number | null;
  output_tokens?: number | null;
  total_tokens?: number | null;
  estimated_cost?: number | null;
  latency_ms: number;
  finish_reason?: string | null;
}
