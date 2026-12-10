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
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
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
