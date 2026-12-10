export type DependencyStatus = 'healthy' | 'unhealthy' | 'unknown';

export interface HealthResponse {
  status: string;
  application: string;
  version: string;
  environment?: string;
}

export interface DependencyCheck {
  status: 'up' | 'down';
  latency_ms?: number | null;
  detail?: string | null;
}

export interface ReadinessResponse {
  status: 'ready' | 'degraded';
  application: string;
  version: string;
  dependencies: {
    postgres: DependencyCheck;
    redis: DependencyCheck;
  };
}

export interface SystemEvent {
  id: string;
  timestamp: string;
  source: 'backend' | 'postgres' | 'redis' | 'frontend';
  severity: 'info' | 'success' | 'warning' | 'error';
  message: string;
}
