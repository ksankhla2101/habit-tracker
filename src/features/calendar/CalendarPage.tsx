import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCurrentDate } from '../../hooks/useCurrentDate';
import {
  formatMonthTitle,
  getCalendarGridDays,
  getNextYearMonth,
  getPreviousYearMonth,
  getYearMonth,
  isFutureLocalDate,
} from '../../lib/dates';
import { buildCompletionSet, completionKey, isHabitActiveOnDate } from '../../lib/streaks';
import { useHabitStore } from '../../store/useHabitStore';
import type { LocalDateString, YearMonthString } from '../../types/models';
import { DailyChecklist } from '../checklist/DailyChecklist';

interface CalendarPageProps {
  onAddHabitClick: () => void;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function CalendarPage({ onAddHabitClick }: CalendarPageProps) {
  const { today } = useCurrentDate();
  const habits = useHabitStore((s) => s.habits);
  const completions = useHabitStore((s) => s.completions);
  const notesByDate = useHabitStore((s) => s.notesByDate);

  const [selectedDate, setSelectedDate] = useState<LocalDateString>(today);
  const [visibleMonth, setVisibleMonth] = useState<YearMonthString>(() => getYearMonth(today));

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);
  const gridDays = useMemo(() => getCalendarGridDays(visibleMonth), [visibleMonth]);

  const handleSelectDate = (date: LocalDateString) => {
    setSelectedDate(date);
    setVisibleMonth(getYearMonth(date));
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
          Calendar & History
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Select any past or current day to review or update your checklist and notes.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Month Calendar Card */}
        <section
          aria-label="Month calendar"
          className="rounded-2xl border border-border bg-surface p-4 shadow-soft sm:p-6 lg:col-span-6"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-text">
              {formatMonthTitle(visibleMonth)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVisibleMonth(getPreviousYearMonth(visibleMonth))}
                aria-label="Previous month"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-bg text-text transition hover:bg-surface-muted"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectDate(today)}
                className="min-h-[44px] rounded-xl border border-border bg-bg px-3 text-xs font-semibold text-accent-text transition hover:bg-accent-soft"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setVisibleMonth(getNextYearMonth(visibleMonth))}
                aria-label="Next month"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-bg text-text transition hover:bg-surface-muted"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_LABELS.map((day) => (
              <div
                key={day}
                className="py-1.5 text-xs font-semibold uppercase tracking-wide text-text-subtle"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {gridDays.map((date) => {
              const inMonth = getYearMonth(date) === visibleMonth;
              const isSelected = date === selectedDate;
              const isToday = date === today;
              const isFuture = isFutureLocalDate(date, today);
              const hasNote = Boolean(notesByDate[date]?.text.trim());

              let activeCount = 0;
              let completedCount = 0;
              if (!isFuture) {
                for (const h of habits) {
                  if (isHabitActiveOnDate(h, date)) {
                    activeCount += 1;
                    if (completionSet.has(completionKey(h.id, date))) {
                      completedCount += 1;
                    }
                  }
                }
              }

              const ratio = activeCount > 0 ? completedCount / activeCount : null;
              const dayNum = Number(date.slice(8, 10));

              let bgStyle = 'bg-bg';
              if (!isFuture && ratio !== null) {
                if (ratio === 1) bgStyle = 'bg-success/20 text-text';
                else if (ratio >= 0.5) bgStyle = 'bg-accent-soft/80 text-text';
                else if (ratio > 0) bgStyle = 'bg-accent-soft/35 text-text';
              }

              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => handleSelectDate(date)}
                  aria-label={`${date}${
                    isFuture
                      ? ', future date'
                      : ratio !== null
                      ? `, ${completedCount} of ${activeCount} habits completed`
                      : ', no active habits'
                  }`}
                  aria-pressed={isSelected}
                  className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl border p-1 text-sm transition ${bgStyle} ${
                    !inMonth ? 'opacity-40' : ''
                  } ${
                    isSelected
                      ? 'border-accent ring-2 ring-accent/40'
                      : isToday
                      ? 'border-accent/60'
                      : 'border-border hover:border-border-strong'
                  }`}
                >
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      isToday ? 'text-accent-text' : 'text-text'
                    }`}
                  >
                    {dayNum}
                  </span>
                  <span className="mt-0.5 text-[10px] tabular-nums text-text-muted">
                    {isFuture ? '—' : activeCount > 0 ? `${completedCount}/${activeCount}` : '·'}
                  </span>
                  {hasNote && (
                    <FileText
                      aria-hidden="true"
                      className="absolute right-1 top-1 h-2.5 w-2.5 text-accent-text"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-success/25 border border-success/40" />
              All done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-accent-soft/80 border border-accent/30" />
              50%+ done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3 w-3 text-accent-text" />
              Has note
            </span>
          </div>
        </section>

        {/* Selected Day Checklist & Note */}
        <div className="lg:col-span-6">
          <DailyChecklist
            selectedDate={selectedDate}
            today={today}
            onSelectDate={handleSelectDate}
            showDateNavigation
            onAddHabitClick={onAddHabitClick}
          />
        </div>
      </div>
    </div>
  );
}
