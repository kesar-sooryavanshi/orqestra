import { useCallback, useEffect, useState } from 'react';
import { healthApi } from '../services/api';
import { HealthResponse, ReadinessResponse, SystemEvent } from '../types/health';

export interface HealthState {
  loading: boolean;
  error: string | null;
  health: HealthResponse | null;
  readiness: ReadinessResponse | null;
  lastCheckedAt: string | null;
  events: SystemEvent[];
  refresh: () => Promise<void>;
}

export function useHealthStatus(): HealthState {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [readiness, setReadiness] = useState<ReadinessResponse | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [events, setEvents] = useState<SystemEvent[]>([]);

  const appendEvent = useCallback((event: Omit<SystemEvent, 'id' | 'timestamp'>) => {
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setEvents((prev) => [
      {
        id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp,
        ...event,
      },
      ...prev.slice(0, 9),
    ]);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, readyRes] = await Promise.all([
        healthApi.getHealth(),
        healthApi.getReadiness(),
      ]);

      setHealth(healthRes);
      setReadiness(readyRes.data);
      setLastCheckedAt(new Date().toLocaleTimeString());

      appendEvent({
        source: 'backend',
        severity: 'success',
        message: `Backend ${healthRes.application} (${healthRes.version}) responded: ${healthRes.status}`,
      });

      const pg = readyRes.data.dependencies.postgres;
      appendEvent({
        source: 'postgres',
        severity: pg.status === 'up' ? 'success' : 'error',
        message:
          pg.status === 'up'
            ? `PostgreSQL connected${pg.latency_ms != null ? ` (${pg.latency_ms} ms)` : ''}`
            : `PostgreSQL unavailable${pg.detail ? `: ${pg.detail}` : ''}`,
      });

      const rd = readyRes.data.dependencies.redis;
      appendEvent({
        source: 'redis',
        severity: rd.status === 'up' ? 'success' : 'error',
        message:
          rd.status === 'up'
            ? `Redis connected${rd.latency_ms != null ? ` (${rd.latency_ms} ms)` : ''}`
            : `Redis unavailable${rd.detail ? `: ${rd.detail}` : ''}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Orqestra backend API';
      setError(msg);
      setHealth(null);
      setReadiness(null);
      setLastCheckedAt(new Date().toLocaleTimeString());
      appendEvent({
        source: 'backend',
        severity: 'error',
        message: `Health check failed: ${msg}`,
      });
    } finally {
      setLoading(false);
    }
  }, [appendEvent]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    loading,
    error,
    health,
    readiness,
    lastCheckedAt,
    events,
    refresh,
  };
}
