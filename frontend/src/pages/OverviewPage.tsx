import { Link } from 'react-router-dom';
import { RefreshCw, Server, Database, Layers, ArrowRight } from 'lucide-react';
import { useHealthStatus } from '../hooks/useHealthStatus';
import { NAV_ITEMS } from '../types/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  Table,
} from '../components/ui';
import { MetricCard } from '../components/dashboard/MetricCard';

export function OverviewPage() {
  const { loading, error, health, readiness, lastCheckedAt, events, refresh } = useHealthStatus();

  const pg = readiness?.dependencies.postgres;
  const rd = readiness?.dependencies.redis;

  const plannedModules = NAV_ITEMS.filter(
    (item) => item.section === 'workspace' && item.path !== '/'
  );

  return (
    <>
      {/* Welcome Header */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="m-0 text-lg font-semibold text-[var(--text-primary)] tracking-tight">
                Welcome to ORQESTRA
              </h2>
              <Badge tone="info">Phase 1 · Foundation</Badge>
            </div>
            <p className="mt-1 mb-0 text-[13px] text-[var(--text-secondary)]">
              Route Smarter. Evaluate Better. Scale Faster. — Core infrastructure, health telemetry,
              and design system foundation.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {lastCheckedAt && (
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Checked {lastCheckedAt}
              </span>
            )}
            <Button size="sm" onClick={() => void refresh()} disabled={loading}>
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Refresh Health
            </Button>
          </div>
        </div>
      </Card>

      {/* Infrastructure Health Section */}
      <Card>
        <CardHeader
          title="Infrastructure Health"
          subtitle="Live connectivity status reported by the FastAPI backend (/api/v1/health & /api/v1/health/ready)"
          action={
            <Badge
              tone={
                error
                  ? 'danger'
                  : readiness?.status === 'ready'
                  ? 'success'
                  : loading
                  ? 'neutral'
                  : 'warning'
              }
            >
              {loading
                ? 'Checking...'
                : error
                ? 'Backend Unreachable'
                : readiness?.status === 'ready'
                ? 'All Systems Ready'
                : 'Degraded'}
            </Badge>
          }
        />
        <CardBody>
          {loading && !health && !error ? (
            <LoadingState label="Querying backend health endpoints..." />
          ) : error ? (
            <ErrorState
              title="Backend API Unavailable"
              message={error}
              onRetry={() => void refresh()}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Backend Status */}
              <div className="p-4 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <Server size={15} className="text-[var(--accent-primary)]" />
                    FastAPI Backend
                  </span>
                  <Badge tone={health?.status === 'ok' ? 'success' : 'danger'}>
                    {health?.status === 'ok' ? 'Connected' : 'Unavailable'}
                  </Badge>
                </div>
                <div className="text-xs font-mono text-[var(--text-secondary)]">
                  {health ? `${health.application} · ${health.version}` : 'No response'}
                </div>
              </div>

              {/* PostgreSQL Status */}
              <div className="p-4 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <Database size={15} className="text-[var(--accent-primary)]" />
                    PostgreSQL
                  </span>
                  <Badge tone={pg?.status === 'up' ? 'success' : 'danger'}>
                    {pg?.status === 'up' ? 'Connected' : 'Disconnected'}
                  </Badge>
                </div>
                <div className="text-xs font-mono text-[var(--text-secondary)]">
                  {pg?.status === 'up'
                    ? `Pool active${pg.latency_ms != null ? ` · ${pg.latency_ms} ms` : ''}`
                    : pg?.detail || 'Waiting for readiness check'}
                </div>
              </div>

              {/* Redis Status */}
              <div className="p-4 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <Layers size={15} className="text-[var(--accent-primary)]" />
                    Redis
                  </span>
                  <Badge tone={rd?.status === 'up' ? 'success' : 'danger'}>
                    {rd?.status === 'up' ? 'Connected' : 'Disconnected'}
                  </Badge>
                </div>
                <div className="text-xs font-mono text-[var(--text-secondary)]">
                  {rd?.status === 'up'
                    ? `PING ok${rd.latency_ms != null ? ` · ${rd.latency_ms} ms` : ''}`
                    : rd?.detail || 'Waiting for readiness check'}
                </div>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Honest Telemetry Placeholders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Routed LLM Requests"
          value={null}
          caption="Available once Model Router is enabled"
        />
        <MetricCard
          title="Median Gateway Latency"
          value={null}
          caption="Available once Observability is enabled"
        />
        <MetricCard
          title="Agent Evaluation Pass Rate"
          value={null}
          caption="Available once Evaluations are enabled"
        />
        <MetricCard
          title="Token Spend (24h)"
          value={null}
          caption="Available once Cost Analytics is enabled"
        />
      </div>

      {/* Platform Module Overview & Recent System Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Platform Module Overview"
            subtitle="Phase 1 establishes the navigation shell; domain modules are scheduled for upcoming phases"
          />
          <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {plannedModules.map((mod) => (
              <Link
                key={mod.path}
                to={mod.path}
                className="p-3 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] transition-colors flex items-start justify-between gap-2 no-underline"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {mod.label}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                    {mod.description}
                  </div>
                </div>
                <ArrowRight size={14} className="text-[var(--text-muted)] shrink-0 mt-0.5" />
              </Link>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Recent System Events"
            subtitle="Live health & readiness probe log for this session"
          />
          {events.length === 0 ? (
            <CardBody>
              <EmptyState
                title="No system events recorded yet"
                description="Health check results and dependency status transitions will appear here."
              />
            </CardBody>
          ) : (
            <Table headers={['Time', 'Source', 'Status', 'Message']}>
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                    {ev.timestamp}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--text-primary)]">
                    {ev.source}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge
                      tone={
                        ev.severity === 'success'
                          ? 'success'
                          : ev.severity === 'error'
                          ? 'danger'
                          : ev.severity === 'warning'
                          ? 'warning'
                          : 'info'
                      }
                    >
                      {ev.severity}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--text-primary)]">{ev.message}</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
