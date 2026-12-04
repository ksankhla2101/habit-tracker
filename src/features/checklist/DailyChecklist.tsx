import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStorage } from '../../app/StorageProvider';
import { EmptyState } from '../../components/EmptyState';
import { ProgressRing } from '../../components/ProgressRing';
import { MAX_DAILY_NOTE_LENGTH, getHabitColorHex } from '../../config/constants';
import { useResolvedTheme } from '../../hooks/useResolvedTheme';
import {
  addDaysToLocalDate,
  formatFullWeekdayDate,
  isFutureLocalDate,
  isValidLocalDateString,
} from '../../lib/dates';
import { buildCompletionSet, completionKey, isHabitActiveOnDate } from '../../lib/streaks';
import { useHabitStore } from '../../store/useHabitStore';
import type { LocalDateString } from '../../types/models';

interface DailyChecklistProps {
  selectedDate: LocalDateString;
  today: LocalDateString;
  onSelectDate?: (date: LocalDateString) => void;
  showDateNavigation?: boolean;
  onAddHabitClick?: () => void;
}

export function DailyChecklist({
  selectedDate,
  today,
  onSelectDate,
  showDateNavigation = true,
  onAddHabitClick,
}: DailyChecklistProps) {
  const storage = useStorage();
  const resolvedTheme = useResolvedTheme();
  const habits = useHabitStore((s) => s.habits);
  const completions = useHabitStore((s) => s.completions);
  const notesByDate = useHabitStore((s) => s.notesByDate);
  const toggleCompletion = useHabitStore((s) => s.toggleCompletion);
  const saveNote = useHabitStore((s) => s.saveNote);

  const isFuture = isFutureLocalDate(selectedDate, today);
  const isToday = selectedDate === today;

  const activeHabits = useMemo(
    () =>
      habits
        .filter((h) => isHabitActiveOnDate(h, selectedDate))
        .sort((a, b) => a.order - b.order),
    [habits, selectedDate]
  );

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);

  const completedCount = useMemo(
    () =>
      activeHabits.reduce(
        (count, h) => count + (completionSet.has(completionKey(h.id, selectedDate)) ? 1 : 0),
        0
      ),
    [activeHabits, completionSet, selectedDate]
  );

  const isPerfectDay = !isFuture && activeHabits.length > 0 && completedCount === activeHabits.length;

  // Daily note state with debounced auto-save
  const storedNoteText = notesByDate[selectedDate]?.text ?? '';
  const [noteDraft, setNoteDraft] = useState(storedNoteText);
  const [noteSaveState, setNoteSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [recentlyToggledId, setRecentlyToggledId] = useState<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const currentNoteDateRef = useRef<LocalDateString>(selectedDate);

  useEffect(() => {
    currentNoteDateRef.current = selectedDate;
    setNoteDraft(storedNoteText);
    setNoteSaveState('idle');
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, [selectedDate, storedNoteText]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleNoteChange = (nextValue: string) => {
    if (isFuture) return;
    const clipped = nextValue.slice(0, MAX_DAILY_NOTE_LENGTH);
    setNoteDraft(clipped);
    setNoteSaveState('saving');

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    const targetDate = selectedDate;
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void saveNote(storage, targetDate, clipped).then(() => {
        if (currentNoteDateRef.current === targetDate) {
          setNoteSaveState('saved');
        }
      });
    }, 450);
  };

  const handleNoteBlur = () => {
    if (isFuture) return;
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
      const targetDate = selectedDate;
      void saveNote(storage, targetDate, noteDraft).then(() => {
        if (currentNoteDateRef.current === targetDate) {
          setNoteSaveState('saved');
        }
      });
    }
  };

  const handleToggle = (habitId: string) => {
    if (isFuture) return;
    setRecentlyToggledId(habitId);
    window.setTimeout(() => {
      setRecentlyToggledId((prev) => (prev === habitId ? null : prev));
    }, 240);
    void toggleCompletion(storage, habitId, selectedDate);
  };

  return (
    <section
      aria-label={`Checklist for ${formatFullWeekdayDate(selectedDate)}`}
      className="rounded-2xl border border-border bg-surface p-4 shadow-soft sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-text sm:text-xl">
              {formatFullWeekdayDate(selectedDate)}
            </h2>
            {isToday && (
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-text">
                Today
              </span>
            )}
            {isFuture && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-text-muted">
                <Lock className="h-3 w-3" />
                Locked
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-text-muted">
            {activeHabits.length === 0
              ? 'No active habits for this date'
              : `${completedCount} of ${activeHabits.length} done`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activeHabits.length > 0 && (
            <ProgressRing completed={completedCount} total={activeHabits.length} size={48} />
          )}
        </div>
      </div>

      {/* Date navigation */}
      {showDateNavigation && onSelectDate && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectDate(addDaysToLocalDate(selectedDate, -1))}
              aria-label="Previous day"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-bg text-text transition hover:bg-surface-muted"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(addDaysToLocalDate(selectedDate, 1))}
              aria-label="Next day"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-bg text-text transition hover:bg-surface-muted"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {!isToday && (
              <button
                type="button"
                onClick={() => onSelectDate(today)}
                className="min-h-[44px] rounded-xl border border-border bg-bg px-3.5 text-xs font-semibold text-accent-text transition hover:bg-accent-soft"
              >
                Today
              </button>
            )}
          </div>

          <label className="relative inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-bg px-3 text-xs font-medium text-text-muted transition hover:border-border-strong">
            <CalendarIcon className="h-3.5 w-3.5 text-text-subtle" />
            <span className="sr-only">Jump to date</span>
            <input
              type="date"
              value={selectedDate}
              aria-label="Choose date"
              onChange={(e) => {
                if (isValidLocalDateString(e.target.value)) {
                  onSelectDate(e.target.value);
                }
              }}
              className="bg-transparent text-xs font-medium text-text focus:outline-none"
            />
          </label>
        </div>
      )}

      {/* Future date notice */}
      {isFuture && (
        <div
          role="status"
          className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-surface-muted px-4 py-3 text-sm text-text-muted"
        >
          <Lock className="h-4 w-4 shrink-0 text-text-subtle" />
          <span>
            Future dates are view-only. Come back on {formatFullWeekdayDate(selectedDate)} to
            check off these habits.
          </span>
        </div>
      )}

      {/* Perfect day subtle state */}
      {isPerfectDay && (
        <div
          role="status"
          className="animate-soft-fade mt-4 flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>Perfect day — all {activeHabits.length} habits completed.</span>
        </div>
      )}

      {/* Habit list */}
      <div className="mt-4 space-y-2.5">
        {activeHabits.length === 0 ? (
          <EmptyState
            title={
              habits.length === 0
                ? 'No habits yet'
                : 'No active habits on this date'
            }
            description={
              habits.length === 0
                ? 'Create your first daily habit to start building consistency.'
                : 'Habits only appear from the date they were created until the date they were archived.'
            }
            action={
              onAddHabitClick ? (
                <button
                  type="button"
                  onClick={onAddHabitClick}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-[rgb(var(--color-on-accent))] transition hover:bg-accent-hover"
                >
                  <Plus className="h-4 w-4" />
                  Add habit
                </button>
              ) : undefined
            }
          />
        ) : (
          activeHabits.map((habit) => {
            const isCompleted = completionSet.has(completionKey(habit.id, selectedDate));
            const colorHex = getHabitColorHex(habit.color, resolvedTheme);
            const animatePop = recentlyToggledId === habit.id && isCompleted;

            return (
              <button
                key={habit.id}
                type="button"
                disabled={isFuture}
                onClick={() => handleToggle(habit.id)}
                aria-pressed={isCompleted}
                className={`group flex min-h-[58px] w-full items-center gap-3.5 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  isFuture
                    ? 'cursor-not-allowed border-border bg-surface-muted/50 opacity-70'
                    : isCompleted
                    ? 'border-border bg-surface-muted/60 hover:border-border-strong'
                    : 'border-border bg-bg hover:border-border-strong hover:bg-surface-muted/40'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                    animatePop ? 'animate-check-pop' : ''
                  }`}
                  style={{
                    borderColor: isCompleted ? colorHex : 'rgb(var(--color-border-strong))',
                    backgroundColor: isCompleted ? colorHex : 'transparent',
                  }}
                >
                  {isCompleted && (
                    <Check
                      className={`h-4 w-4 ${
                        resolvedTheme === 'dark' ? 'text-slate-950' : 'text-white'
                      }`}
                      strokeWidth={3}
                    />
                  )}
                </span>

                <span className="text-xl leading-none" aria-hidden="true">
                  {habit.emoji}
                </span>

                <span
                  className={`flex-1 text-sm font-medium transition sm:text-base ${
                    isCompleted ? 'text-text-muted line-through decoration-text-subtle/60' : 'text-text'
                  }`}
                >
                  {habit.name}
                </span>

                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: colorHex }}
                />
              </button>
            );
          })
        )}
      </div>

      {/* Daily note */}
      <div className="mt-5 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <label htmlFor={`note-${selectedDate}`} className="text-xs font-semibold uppercase tracking-wide text-text-muted">
            Daily note
          </label>
          <div className="flex items-center gap-2 text-xs text-text-subtle">
            {noteSaveState === 'saving' && <span>Saving…</span>}
            {noteSaveState === 'saved' && <span className="text-accent-text">Saved</span>}
            <span className="tabular-nums">
              {noteDraft.length}/{MAX_DAILY_NOTE_LENGTH}
            </span>
          </div>
        </div>
        <textarea
          id={`note-${selectedDate}`}
          value={noteDraft}
          disabled={isFuture}
          maxLength={MAX_DAILY_NOTE_LENGTH}
          onChange={(e) => handleNoteChange(e.target.value)}
          onBlur={handleNoteBlur}
          rows={2}
          placeholder={
            isFuture
              ? 'Notes can be added once this day arrives.'
              : 'Optional reflection for this day…'
          }
          className="mt-2 w-full resize-none rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-subtle focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>
    </section>
  );
}
