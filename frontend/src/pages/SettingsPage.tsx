import React from 'react';
import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { ThemePreference, useTheme } from '../themes/ThemeProvider';
import { Badge, Card, CardBody, CardHeader } from '../components/ui';
import { getApiBaseUrl } from '../services/api';

function ThemeMiniPreview({ mode }: { mode: 'day' | 'night' }) {
  return (
    <div
      data-theme={mode}
      aria-hidden="true"
      className="w-full h-20 rounded border border-[var(--border-default)] bg-[var(--bg-main)] flex overflow-hidden"
    >
      <div className="w-10 bg-[var(--bg-sidebar)] border-r border-[var(--border-default)] p-1.5 flex flex-col gap-1">
        <div className="h-2 rounded-sm bg-[var(--nav-active-bg)]" />
        <div className="h-1.5 rounded-sm bg-[var(--bg-subtle)]" />
        <div className="h-1.5 rounded-sm bg-[var(--bg-subtle)]" />
      </div>
      <div className="flex-1 p-2 flex flex-col gap-1.5">
        <div className="flex gap-1.5">
          <div className="flex-1 h-5 rounded-sm bg-[var(--bg-card)] border border-[var(--border-default)]" />
          <div className="flex-1 h-5 rounded-sm bg-[var(--bg-card)] border border-[var(--border-default)]" />
        </div>
        <div className="flex-1 rounded-sm bg-[var(--bg-card)] border border-[var(--border-default)] px-2 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--status-success)]" />
          <span className="h-1.5 w-1/2 rounded-sm bg-[var(--accent-primary)]" />
        </div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { preference, resolvedTheme, systemTheme, setPreference } = useTheme();

  const options: Array<{
    id: ThemePreference;
    title: string;
    description: string;
    icon: React.ReactNode;
    preview: 'day' | 'night';
  }> = [
    {
      id: 'day',
      title: 'Day Theme',
      description: 'White-first enterprise surfaces with dark navy active navigation.',
      icon: <Sun size={15} />,
      preview: 'day',
    },
    {
      id: 'night',
      title: 'Night Theme',
      description: 'Midnight black canvas with low-glare slate surfaces and subtle navy accents.',
      icon: <Moon size={15} />,
      preview: 'night',
    },
    {
      id: 'system',
      title: 'System Preference',
      description: `Automatically matches your OS appearance (currently ${systemTheme}).`,
      icon: <Monitor size={15} />,
      preview: systemTheme,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader
          title="Appearance"
          subtitle="Choose Day, Night, or System theme. Your selection persists across browser refreshes."
          action={<Badge tone="info">Active: {resolvedTheme}</Badge>}
        />
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {options.map((opt) => {
              const selected = preference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPreference(opt.id)}
                  aria-pressed={selected}
                  className={`text-left p-3.5 rounded-lg border transition-colors flex flex-col gap-3 ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <ThemeMiniPreview mode={opt.preview} />
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
                      {opt.icon}
                      {opt.title}
                    </span>
                    {selected && (
                      <span className="w-5 h-5 rounded-full bg-[var(--accent-primary)] text-[var(--accent-contrast)] inline-flex items-center justify-center">
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                  <p className="m-0 text-xs text-[var(--text-secondary)]">{opt.description}</p>
                </button>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="System Configuration"
          subtitle="Frontend-to-backend connection details (credentials are never exposed to the browser)"
        />
        <CardBody className="flex flex-col gap-2 text-xs">
          <div className="flex items-center justify-between py-1.5 border-b border-[var(--border-subtle)]">
            <span className="text-[var(--text-secondary)]">Backend API Base URL</span>
            <span className="font-mono text-[var(--text-primary)]">{getApiBaseUrl()}</span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="text-[var(--text-secondary)]">Platform Phase</span>
            <span className="font-mono text-[var(--text-primary)]">Phase 1 — Foundation</span>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
