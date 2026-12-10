import {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ModelsListResponse,
} from '../types/gateway';
import { HealthResponse, ReadinessResponse } from '../types/health';

const DEFAULT_API_BASE = 'http://localhost:8000';

export function getApiBaseUrl(): string {
  const envUrl = import.meta.env?.VITE_API_BASE_URL;
  return typeof envUrl === 'string' && envUrl.trim().length > 0
    ? envUrl.replace(/\/+$/, '')
    : DEFAULT_API_BASE;
}

export class ApiError extends Error {
  status: number;
  errorCategory?: string;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown, errorCategory?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
    this.errorCategory = errorCategory;
  }
}

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      `Request failed with status ${response.status}`,
      response.status,
      data
    );
  }

  return data as T;
}

export const healthApi = {
  getHealth: (signal?: AbortSignal) => fetchJson<HealthResponse>('/api/v1/health', signal),
  getReadiness: async (signal?: AbortSignal): Promise<{ ok: boolean; data: ReadinessResponse }> => {
    const url = `${getApiBaseUrl()}/api/v1/health/ready`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
    const data = (await response.json().catch(() => null)) as ReadinessResponse | null;
    if (!data) {
      throw new ApiError(`Readiness check failed with status ${response.status}`, response.status);
    }
    return { ok: response.ok, data };
  },
};

export const gatewayApi = {
  getModels: (signal?: AbortSignal) => fetchJson<ModelsListResponse>('/api/v1/models', signal),
  chatCompletion: async (
    payload: ChatCompletionRequest,
    signal?: AbortSignal
  ): Promise<ChatCompletionResponse> => {
    const url = `${getApiBaseUrl()}/api/v1/chat/completions`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail =
        data && typeof data === 'object' && 'detail' in data
          ? String((data as { detail: unknown }).detail)
          : `Gateway request failed with status ${response.status}`;
      const errorCategory =
        data && typeof data === 'object' && 'error_category' in data
          ? String((data as { error_category: unknown }).error_category)
          : undefined;
      throw new ApiError(detail, response.status, data, errorCategory);
    }

    return data as ChatCompletionResponse;
  },
};
