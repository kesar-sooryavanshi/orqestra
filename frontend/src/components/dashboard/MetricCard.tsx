import { Card } from '../ui';

export interface MetricCardProps {
  title: string;
  value?: string | null;
  caption?: string;
}

export function MetricCard({ title, value, caption }: MetricCardProps) {
  const hasValue = value !== undefined && value !== null && value !== '';

  return (
    <Card className="p-4 flex flex-col gap-2">
      <div className="text-xs font-medium text-[var(--text-secondary)]">{title}</div>
      {hasValue ? (
        <div className="font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
          {value}
        </div>
      ) : (
        <div className="text-sm font-medium text-[var(--text-muted)] py-1">
          Not available yet
        </div>
      )}
      {caption && <div className="text-[11px] text-[var(--text-secondary)]">{caption}</div>}
    </Card>
  );
}
