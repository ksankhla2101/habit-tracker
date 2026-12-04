import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  LayoutDashboard,
  ListChecks,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { APP_NAME } from '../config/constants';
import { useHabitStore } from '../store/useHabitStore';

interface LayoutProps {
  children: ReactNode;
  onAddHabitClick: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, end: false },
  { to: '/habits', label: 'Habits', icon: ListChecks, end: false },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
] as const;

export function Layout({ children, onAddHabitClick }: LayoutProps) {
  const error = useHabitStore((s) => s.error);
  const clearError = useHabitStore((s) => s.clearError);

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[rgb(var(--color-on-accent))]"
      >
        Skip to content
      </a>

      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-border md:bg-surface">
        <div className="flex h-full flex-col justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5 px-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-[rgb(var(--color-on-accent))]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-text">{APP_NAME}</span>
            </div>

            <button
              type="button"
              onClick={onAddHabitClick}
              className="mt-6 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-[rgb(var(--color-on-accent))] shadow-soft transition hover:bg-accent-hover"
            >
              <Plus className="h-4 w-4" />
              Add habit
            </button>

            <nav aria-label="Primary navigation" className="mt-6 space-y-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                      isActive
                        ? 'bg-accent-soft text-accent-text'
                        : 'text-text-muted hover:bg-surface-muted hover:text-text'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="rounded-xl border border-border bg-bg p-3 text-xs text-text-subtle">
            Local-first storage. Your data stays on this device.
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-[rgb(var(--color-on-accent))]">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-text">{APP_NAME}</span>
        </div>

        <button
          type="button"
          onClick={onAddHabitClick}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-[rgb(var(--color-on-accent))] transition hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          Add habit
        </button>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 pb-24 md:pb-10">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={clearError}
                aria-label="Dismiss error"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-danger/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition ${
                  isActive ? 'text-accent-text' : 'text-text-muted hover:text-text'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
