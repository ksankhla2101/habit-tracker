import {
  ArrowRight,
  BarChart3,
  Bell,
  CalendarDays,
  Flame,
  ListChecks,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useStorage } from '../../app/StorageProvider';
import { getHabitColorHex } from '../../config/constants';
import { useCurrentDate } from '../../hooks/useCurrentDate';
import { useReminderScheduler } from '../../hooks/useReminderScheduler';
import { useResolvedTheme } from '../../hooks/useResolvedTheme';
import { buildMonthlyReport, formatPercent } from '../../lib/analytics';
import {
  formatFullWeekdayDate,
  formatMonthShortName,
  getGreetingForHour,
  getPreviousYearMonth,
  getYearMonth,
} from '../../lib/dates';
import {
  buildCompletionSet,
  calculateHabitStreaks,
  calculatePerfectDayStreak,
  getCompletedDatesForHabit,
} from '../../lib/streaks';
import { useHabitStore } from '../../store/useHabitStore';
import { DailyChecklist } from '../checklist/DailyChecklist';

interface DashboardPageProps {
  onAddHabitClick: () => void;
}

export function DashboardPage({ onAddHabitClick }: DashboardPageProps) {
  const storage = useStorage();
  const resolvedTheme = useResolvedTheme();
  const { today, currentTime } = useCurrentDate();
  const habits = useHabitStore((s) => s.habits);
  const completions = useHabitStore((s) => s.completions);
  const settings = useHabitStore((s) => s.settings);
  const dismissReportMonth = useHabitStore((s) => s.dismissReportMonth);

  const { remainingToday, shouldShowInAppNudge, dismissNudgeToday, notifStatus } =
    useReminderScheduler(today, currentTime);

  const currentMonth = getYearMonth(today);
  const previousMonth = getPreviousYearMonth(currentMonth);

  const currentReport = useMemo(
    () => buildMonthlyReport(currentMonth, habits, completions, today),
    [currentMonth, habits, completions, today]
  );

  const previousReport = useMemo(
    () => buildMonthlyReport(previousMonth, habits, completions, today),
    [previousMonth, habits, completions, today]
  );

  const showReportBanner =
    previousReport.hasAnyData && !settings.dismissedReportMonths.includes(previousMonth);

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);

  const perfectDayStreak = useMemo(
    () => calculatePerfectDayStreak(habits, completionSet, today),
    [habits, completionSet, today]
  );

  const topHabitStreaks = useMemo(() => {
    const activeHabits = habits.filter((h) => h.archivedDate === null);
    return activeHabits
      .map((habit) => {
        const dates = getCompletedDatesForHabit(habit.id, completions);
        const streaks = calculateHabitStreaks(habit, dates, today);
        return { habit, ...streaks };
      })
      .sort((a, b) => {
        if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
        return b.longestStreak - a.longestStreak;
      })
      .slice(0, 4);
  }, [habits, completions, today]);

  const greeting = getGreetingForHour(new Date().getHours());
  const monthPercentNum =
    currentReport.overallRate !== null ? Math.round(currentReport.overallRate * 100) : null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-accent-text">{formatFullWeekdayDate(today)}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            {greeting}
          </h1>
        </div>
        <Link
          to="/calendar"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-surface px-3.5 text-sm font-medium text-text shadow-soft transition hover:bg-surface-muted"
        >
          <CalendarDays className="h-4 w-4 text-text-muted" />
          <span>Browse past days</span>
        </Link>
      </header>

      {/* Finalized previous month report banner */}
      {showReportBanner && (
        <div className="animate-soft-fade flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent-soft/50 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-[rgb(var(--color-on-accent))]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-text">
                Your {formatMonthShortName(previousMonth)} report is ready
              </p>
              <p className="text-xs text-text-muted">
                Overall consistency: {formatPercent(previousReport.overallRate)} across{' '}
                {previousReport.totalHabitsTracked} habit
                {previousReport.totalHabitsTracked === 1 ? '' : 's'}.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/analytics?month=${previousMonth}`}
              onClick={() => void dismissReportMonth(storage, previousMonth)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold text-[rgb(var(--color-on-accent))] transition hover:bg-accent-hover"
            >
              <span>View report</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void dismissReportMonth(storage, previousMonth)}
              aria-label="Dismiss monthly report notification"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-text-muted transition hover:bg-surface/70 hover:text-text"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Gentle in-app reminder nudge */}
      {shouldShowInAppNudge && (
        <div
          role="status"
          className="animate-soft-fade flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3"
        >
          <div className="flex items-center gap-3">
            <Bell className="h-4 w-4 shrink-0 text-warning" />
            <p className="text-sm text-text">
              Gentle reminder: you still have{' '}
              <span className="font-semibold">
                {remainingToday} habit{remainingToday === 1 ? '' : 's'}
              </span>{' '}
              unchecked today.
              {(notifStatus === 'denied' || notifStatus === 'unsupported') && (
                <span className="ml-1 text-xs text-text-muted">
                  (Browser notifications unavailable — using in-app nudge.)
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={dismissNudgeToday}
            className="min-h-[44px] rounded-xl px-3 text-xs font-medium text-text-muted transition hover:bg-surface/60 hover:text-text"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 2-column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's Checklist */}
        <div className="lg:col-span-7">
          <DailyChecklist
            selectedDate={today}
            today={today}
            showDateNavigation={false}
            onAddHabitClick={onAddHabitClick}
          />
        </div>

        {/* Summary & Streaks Column */}
        <div className="space-y-5 lg:col-span-5">
          {/* Month-to-date summary */}
          <section
            aria-label="Current month consistency"
            className="rounded-2xl border border-border bg-surface p-5 shadow-soft"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  {formatMonthShortName(currentMonth)} so far
                </p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-text">
                  {formatPercent(currentReport.overallRate)}
                </p>
              </div>
              <Link
                to="/analytics"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-semibold text-accent-text transition hover:bg-accent-soft"
              >
                <span>Analytics</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: `${monthPercentNum ?? 0}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-text-muted">
              <span>{currentReport.totalCompleted} completed</span>
              <span>{currentReport.totalIncomplete} missed / remaining</span>
            </div>

            {/* Compact daily bar strip */}
            {currentReport.dailySeries.length > 0 && (
              <div className="mt-4 pt-3 border-t border-border">
                <p className="mb-2 text-[11px] font-medium text-text-subtle">
                  Daily completion across {formatMonthShortName(currentMonth)}
                </p>
                <div
                  className="flex h-12 items-end gap-1"
                  role="img"
                  aria-label="Compact daily completion bars for current month"
                >
                  {currentReport.dailySeries.map((point) => {
                    const heightPct = point.rate !== null ? Math.max(8, point.rate) : 6;
                    return (
                      <div
                        key={point.date}
                        title={`${point.date}: ${point.rate !== null ? `${point.rate}%` : 'No active habits'}`}
                        className="flex-1 rounded-t-sm transition-all"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor:
                            point.rate === null
                              ? 'rgb(var(--color-surface-muted))'
                              : point.rate === 100
                              ? 'rgb(var(--color-success))'
                              : 'rgb(var(--color-accent))',
                          opacity: point.rate === null ? 0.5 : 0.35 + (point.rate / 100) * 0.65,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Streaks */}
          <section
            aria-label="Streaks"
            className="rounded-2xl border border-border bg-surface p-5 shadow-soft"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-text">Streaks</h2>
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <Trophy className="h-3.5 w-3.5 text-warning" />
                Best perfect: {perfectDayStreak.longestStreak}d
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-xl bg-surface-muted/70 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
                  <Flame className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text">Perfect-day streak</p>
                  <p className="text-xs text-text-muted">All active habits completed</p>
                </div>
              </div>
              <span className="text-xl font-bold tabular-nums text-text">
                {perfectDayStreak.currentStreak}d
              </span>
            </div>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Top habit streaks
              </p>
              {topHabitStreaks.length === 0 ? (
                <p className="py-2 text-sm text-text-muted">
                  Add habits to start building streaks.
                </p>
              ) : (
                topHabitStreaks.map(({ habit, currentStreak, longestStreak }) => (
                  <Link
                    key={habit.id}
                    to={`/habits/${habit.id}`}
                    className="flex min-h-[44px] items-center justify-between rounded-xl border border-border bg-bg px-3 py-2 transition hover:border-border-strong hover:bg-surface-muted/50"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: getHabitColorHex(habit.color, resolvedTheme) }}
                      />
                      <span className="text-base">{habit.emoji}</span>
                      <span className="truncate text-sm font-medium text-text">{habit.name}</span>
                    </div>
                    <div className="ml-2 shrink-0 text-right">
                      <span className="text-sm font-semibold tabular-nums text-text">
                        {currentStreak}d
                      </span>
                      <span className="ml-1.5 text-xs tabular-nums text-text-subtle">
                        (best {longestStreak}d)
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>

          {/* Quick links */}
          <section aria-label="Quick links" className="grid grid-cols-3 gap-2.5">
            <Link
              to="/habits"
              className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-surface p-3 text-center shadow-soft transition hover:border-border-strong hover:bg-surface-muted/50"
            >
              <ListChecks className="h-5 w-5 text-accent-text" />
              <span className="text-xs font-medium text-text">Habits</span>
            </Link>
            <Link
              to="/calendar"
              className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-surface p-3 text-center shadow-soft transition hover:border-border-strong hover:bg-surface-muted/50"
            >
              <CalendarDays className="h-5 w-5 text-accent-text" />
              <span className="text-xs font-medium text-text">History</span>
            </Link>
            <Link
              to="/analytics"
              className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-surface p-3 text-center shadow-soft transition hover:border-border-strong hover:bg-surface-muted/50"
            >
              <BarChart3 className="h-5 w-5 text-accent-text" />
              <span className="text-xs font-medium text-text">Analytics</span>
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
