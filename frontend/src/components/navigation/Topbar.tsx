import { useLocation } from 'react-router-dom';
import { Menu, Sun, Moon, Monitor, ChevronRight, User } from 'lucide-react';
import { NAV_ITEMS } from '../../types/navigation';
import { ThemePreference, useTheme } from '../../themes/ThemeProvider';
import { Badge, Button } from '../ui';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const { pathname } = useLocation();
  const { preference, resolvedTheme, setPreference, toggleTheme } = useTheme();

  const current = NAV_ITEMS.find((item) => item.path === pathname) ?? NAV_ITEMS[0];

  const themeButtons: Array<{ id: ThemePreference; label: string; icon: React.ReactNode }> = [
    { id: 'day', label: 'Day', icon: <Sun size={13} /> },
    { id: 'night', label: 'Night', icon: <Moon size={13} /> },
    { id: 'system', label: 'System', icon: <Monitor size={13} /> },
  ];

  return (
    <header className="h-[56px] shrink-0 bg-[var(--bg-sidebar)] border-b border-[var(--border-default)] px-4 md:px-6 flex items-center justify-between gap-3 transition-colors">
      {/* Left: Mobile toggle + Breadcrumb & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="md:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          <Menu size={18} />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="hidden sm:inline text-xs font-medium text-[var(--text-muted)]">
            Orqestra Workspace
          </span>
          <ChevronRight size={13} className="hidden sm:inline text-[var(--text-muted)]" />
          <h1 className="m-0 text-[15px] font-semibold text-[var(--text-primary)] truncate">
            {current.label}
          </h1>
          <Badge tone={current.phaseStatus === 'active' ? 'info' : 'neutral'} className="hidden sm:inline-flex">
            {current.phaseStatus === 'active' ? 'Phase 1' : 'Planned'}
          </Badge>
        </div>
      </div>

      {/* Right: Appearance switcher + User profile placeholder */}
      <div className="flex items-center gap-2.5">
        {/* Segmented Day / Night / System Switcher */}
        <div
          role="group"
          aria-label="Appearance mode"
          className="hidden sm:inline-flex items-center p-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-default)]"
        >
          {themeButtons.map((btn) => {
            const active = preference === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setPreference(btn.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {btn.icon}
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile Quick Toggle */}
        <Button
          size="sm"
          onClick={toggleTheme}
          className="sm:hidden"
          aria-label={`Switch to ${resolvedTheme === 'day' ? 'Night' : 'Day'} theme`}
        >
          {resolvedTheme === 'day' ? <Moon size={14} /> : <Sun size={14} />}
        </Button>

        {/* User Profile Placeholder */}
        <div
          className="h-8 px-2.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center gap-2"
          title="User profile (authentication planned for future phase)"
        >
          <div className="w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center">
            <User size={12} />
          </div>
          <span className="hidden lg:inline text-xs font-medium text-[var(--text-secondary)]">
            Local Engineer
          </span>
        </div>
      </div>
    </header>
  );
}
