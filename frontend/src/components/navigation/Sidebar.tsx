import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Terminal,
  GitFork,
  Swords,
  ShieldCheck,
  Activity,
  DollarSign,
  BookMarked,
  FlaskConical,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '../../types/navigation';
import { cn } from '../../utils/cn';

const ICONS: Record<string, React.ReactNode> = {
  '/': <LayoutDashboard size={17} />,
  '/playground': <Terminal size={17} />,
  '/router': <GitFork size={17} />,
  '/arena': <Swords size={17} />,
  '/evaluations': <ShieldCheck size={17} />,
  '/observability': <Activity size={17} />,
  '/cost': <DollarSign size={17} />,
  '/registry': <BookMarked size={17} />,
  '/experiments': <FlaskConical size={17} />,
  '/settings': <Settings size={17} />,
};

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sections: Array<{ key: 'workspace' | 'system'; label: string }> = [
    { key: 'workspace', label: 'Workspace' },
    { key: 'system', label: 'System' },
  ];

  const renderContent = (isDrawer: boolean) => {
    const compact = collapsed && !isDrawer;
    return (
      <aside
        aria-label="Primary navigation"
        className={cn(
          'h-full flex flex-col shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border-default)] transition-all duration-200',
          compact ? 'w-[68px]' : 'w-[248px]'
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            'h-[56px] border-b border-[var(--border-subtle)] flex items-center gap-2.5 px-4',
            compact ? 'justify-center px-3' : 'justify-between'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-[30px] h-[30px] rounded-md bg-[var(--accent-primary)] text-[var(--accent-contrast)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2.2" />
                <path
                  d="M12 4V12L17.5 15.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            {!compact && (
              <div className="min-w-0">
                <div className="text-[13px] font-bold tracking-[0.08em] text-[var(--text-primary)] leading-tight">
                  ORQESTRA
                </div>
                <div className="text-[10px] text-[var(--text-secondary)] truncate mt-0.5">
                  AI Infrastructure
                </div>
              </div>
            )}
          </div>

          {isDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <X size={16} />
            </button>
          ) : (
            !compact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                <PanelLeftClose size={15} />
              </button>
            )
          )}
        </div>

        {/* Navigation Links */}
        <nav className={cn('flex-1 overflow-y-auto', compact ? 'p-2.5' : 'p-3')}>
          {sections.map((section, idx) => {
            const items = NAV_ITEMS.filter((item) => item.section === section.key);
            return (
              <div key={section.key} className={idx === 0 ? '' : 'mt-5'}>
                {!compact && (
                  <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    {section.label}
                  </div>
                )}
                <div className="flex flex-col gap-0.5">
                  {items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/'}
                      title={compact ? item.label : undefined}
                      onClick={() => {
                        if (isDrawer) onCloseMobile();
                      }}
                      className={({ isActive }) =>
                        cn(
                          'h-9 flex items-center gap-2.5 rounded-md border text-[13px] transition-colors',
                          compact ? 'justify-center px-0' : 'px-2.5',
                          isActive
                            ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] border-[var(--nav-active-border)] font-semibold'
                            : 'bg-transparent text-[var(--nav-text)] border-transparent font-medium hover:bg-[var(--nav-hover-bg)]'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className="inline-flex shrink-0"
                            style={{
                              color: isActive ? 'var(--nav-active-icon)' : 'var(--nav-icon)',
                            }}
                          >
                            {ICONS[item.path]}
                          </span>
                          {!compact && <span className="truncate">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-[var(--border-subtle)]">
          {compact ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-full h-8 flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <PanelLeftOpen size={15} />
            </button>
          ) : (
            <div className="px-2.5 py-2 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
              <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                Phase 1 Foundation
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Route Smarter. Evaluate Better.
              </div>
            </div>
          )}
        </div>
      </aside>
    );
  };

  return (
    <>
      <div className="hidden md:block h-full">{renderContent(false)}</div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 flex md:hidden"
          onClick={onCloseMobile}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
