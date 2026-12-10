import React from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

/* Button */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  const variantClasses = {
    primary:
      'bg-[var(--accent-primary)] text-[var(--accent-contrast)] border-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)]',
    secondary:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)]',
    ghost:
      'bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
  }[variant];

  const sizeClasses = size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8.5 px-3.5 text-[13px] py-1.5';

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md border font-medium whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses,
        sizeClasses,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* Card */
export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg shadow-[var(--shadow-sm)] transition-colors',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)]">
      <div className="min-w-0">
        <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 mb-0 text-xs text-[var(--text-secondary)]">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

/* Badge */
export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-default)]',
    success:
      'bg-[var(--status-success-bg)] text-[var(--status-success)] border-[var(--status-success-border)]',
    warning:
      'bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning-border)]',
    danger:
      'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger-border)]',
    info: 'bg-[var(--status-info-bg)] text-[var(--status-info)] border-[var(--status-info-border)]',
  }[tone];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 h-[22px] px-2 rounded text-[11px] font-medium border whitespace-nowrap',
        tones,
        className
      )}
    >
      {children}
    </span>
  );
}

/* Input */
export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full h-9 px-3 rounded-md text-[13px] bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-default)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] transition-colors',
        className
      )}
      {...props}
    />
  );
}

/* Table */
export function Table({
  headers,
  children,
}: {
  headers: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-[13px] text-left">
        <thead>
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] bg-[var(--bg-subtle)] border-b border-[var(--border-default)] whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">{children}</tbody>
      </table>
    </div>
  );
}

/* Loading, Empty, Error States */
export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-8 text-xs text-[var(--text-secondary)]" role="status">
      <Loader2 size={15} className="animate-spin text-[var(--accent-primary)]" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-8 px-4 gap-2">
      <div className="w-9 h-9 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)]">
        <Inbox size={17} />
      </div>
      <div className="text-[13px] font-medium text-[var(--text-primary)]">{title}</div>
      <p className="m-0 max-w-md text-xs text-[var(--text-secondary)]">{description}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Connection Error',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 flex-wrap p-4 rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle size={16} className="text-[var(--status-danger)] mt-0.5 shrink-0" />
        <div>
          <div className="text-[13px] font-semibold text-[var(--status-danger)]">{title}</div>
          <div className="text-xs text-[var(--text-primary)] mt-0.5">{message}</div>
        </div>
      </div>
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
