import { ArrowLeft, ChevronLeft, ChevronRight, Flame, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { getHabitColorHex } from '../../config/constants';
import { useCurrentDate } from '../../hooks/useCurrentDate';
import { useResolvedTheme } from '../../hooks/useResolvedTheme';
import { formatPercent } from '../../lib/analytics';
import {
  addDaysToLocalDate,
  enumerateDates,
  formatMonthTitle,
  formatShortDate,
  getCalendarGridDays,
  getMonthBounds,
  getNextYearMonth,
  getPreviousYearMonth,
  getYearMonth,
  isFutureLocalDate,
} from '../../lib/dates';
import {
  calculateHabitStreaks,
  getCompletedDatesForHabit,
  isHabitActiveOnDate,
} from '../../lib/streaks';
import { useHabitStore } from '../../store/useHabitStore';
import type { YearMonthString } from '../../types/models';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function HabitDetailPage() {
  const { habitId } = useParams<{ habitId: string }>();
  const resolvedTheme = useResolvedTheme();
  const { today } = useCurrentDate();
  const habits = useHabitStore((s) => s.habits);
  const completions = useHabitStore((s) => s.completions);

  const habit = useMemo(() => habits.find((h) => h.id === habitId), [habits, habitId]);
  const [visibleMonth, setVisibleMonth] = useState<YearMonthString>(() => getYearMonth(today));

  const stats = useMemo(() => {
    if (!habit) return null;

    const completedDates = getCompletedDatesForHabit(habit.id, completions);
    const streaks = calculateHabitStreaks(habit, completedDates, today);

    // All-time completion %
    const effectiveEnd =
      habit.archivedDate !== null && habit.archivedDate <= today
        ? addDaysToLocalDate(habit.archivedDate, -1)
        : today;
    const allDays =
      effectiveEnd >= habit.createdDate ? enumerateDates(habit.createdDate, effectiveEnd) : [];
    let allActive = 0;
    let allDone = 0;
    for (const d of allDays) {
      if (isHabitActiveOnDate(habit, d)) {
        allActive += 1;
        if (completedDates.has(d)) allDone += 1;
      }
    }
    const allTimeRate = allActive > 0 ? allDone / allActive : null;

    // This-month completion %
    const currentYm = getYearMonth(today);
    const monthBounds = getMonthBounds(currentYm);
    const monthDays =
      monthBounds.start <= today ? enumerateDates(monthBounds.start, today) : [];
    let monthActive = 0;
    let monthDone = 0;
    for (const d of monthDays) {
      if (isHabitActiveOnDate(habit, d)) {
        monthActive += 1;
        if (completedDates.has(d)) monthDone += 1;
      }
    }
    const thisMonthRate = monthActive > 0 ? monthDone / monthActive : null;

    return {
      completedDates,
      streaks,
      allActive,
      allDone,
      allTimeRate,
      monthActive,
      monthDone,
      thisMonthRate,
    };
  }, [habit, completions, today]);

  if (!habit || !stats) {
    return (
      <div className="space-y-4">
        <Link
          to="/habits"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-accent-text hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Habits
        </Link>
        <EmptyState
          title="Habit not found"
          description="This habit may have been permanently deleted."
        />
      </div>
    );
  }

  const colorHex = getHabitColorHex(habit.color, resolvedTheme);
  const gridDays = getCalendarGridDays(visibleMonth);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/habits"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-accent-text hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Habits
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-2xl shadow-soft"
            style={{ borderColor: colorHex }}
          >
            {habit.emoji}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-text">{habit.name}</h1>
              {habit.archivedDate && (
                <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-text-muted">
                  Archived {formatShortDate(habit.archivedDate)}
                </span>
              )}
            </div>
            <p className="text-sm text-text-muted">
              Started {formatShortDate(habit.createdDate)}
            </p>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
          <div className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
            <Flame className="h-3.5 w-3.5 text-accent-text" />
            <span>Current streak</span>
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-text">
            {stats.streaks.currentStreak}d
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
          <div className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
            <Trophy className="h-3.5 w-3.5 text-warning" />
            <span>Longest streak</span>
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-text">
            {stats.streaks.longestStreak}d
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
          <p className="text-xs font-medium text-text-muted">This month</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-text">
            {formatPercent(stats.thisMonthRate)}
          </p>
          <p className="mt-0.5 text-xs text-text-subtle">
            {stats.monthDone}/{stats.monthActive} days
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
          <p className="text-xs font-medium text-text-muted">All-time</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-text">
            {formatPercent(stats.allTimeRate)}
          </p>
          <p className="mt-0.5 text-xs text-text-subtle">
            {stats.allDone}/{stats.allActive} active days
          </p>
        </div>
      </div>

      {/* Month Heatmap */}
      <section
        aria-label="Habit monthly heatmap"
        className="rounded-2xl border border-border bg-surface p-5 shadow-soft"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-text">
            {formatMonthTitle(visibleMonth)}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setVisibleMonth(getPreviousYearMonth(visibleMonth))}
              aria-label="Previous month"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-bg text-text hover:bg-surface-muted"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setVisibleMonth(getNextYearMonth(visibleMonth))}
              aria-label="Next month"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-bg text-text hover:bg-surface-muted"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1 text-xs font-semibold text-text-subtle">
              {day}
            </div>
          ))}
          {gridDays.map((date) => {
            const inMonth = getYearMonth(date) === visibleMonth;
            const isFuture = isFutureLocalDate(date, today);
            const active = !isFuture && isHabitActiveOnDate(habit, date);
            const completed = active && stats.completedDates.has(date);
            const dayNum = Number(date.slice(8, 10));

            return (
              <div
                key={date}
                title={`${date}: ${
                  isFuture
                    ? 'Future'
                    : !active
                    ? 'Inactive'
                    : completed
                    ? 'Completed'
                    : 'Not completed'
                }`}
                className={`flex h-11 items-center justify-center rounded-xl border text-xs font-semibold tabular-nums ${
                  !inMonth ? 'opacity-35' : ''
                } ${
                  completed
                    ? 'border-transparent text-white dark:text-slate-950'
                    : active
                    ? 'border-border bg-bg text-text-muted'
                    : 'border-dashed border-border/70 bg-surface-muted/40 text-text-subtle'
                }`}
                style={completed ? { backgroundColor: colorHex } : undefined}
              >
                {dayNum}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded" style={{ backgroundColor: colorHex }} />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-border bg-bg" />
            Missed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-dashed border-border bg-surface-muted/40" />
            Inactive / Future
          </span>
        </div>
      </section>
    </div>
  );
}
