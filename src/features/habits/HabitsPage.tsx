import {
  Archive,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStorage } from '../../app/StorageProvider';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { getHabitColorHex } from '../../config/constants';
import { useCurrentDate } from '../../hooks/useCurrentDate';
import { useResolvedTheme } from '../../hooks/useResolvedTheme';
import { formatShortDate } from '../../lib/dates';
import { calculateHabitStreaks, getCompletedDatesForHabit } from '../../lib/streaks';
import { useHabitStore } from '../../store/useHabitStore';
import type { Habit, HabitColorId } from '../../types/models';
import { DeleteHabitModal } from './DeleteHabitModal';
import { HabitFormModal } from './HabitFormModal';

interface HabitsPageProps {
  onAddHabitClick: () => void;
}

export function HabitsPage({ onAddHabitClick }: HabitsPageProps) {
  const storage = useStorage();
  const resolvedTheme = useResolvedTheme();
  const { today } = useCurrentDate();
  const habits = useHabitStore((s) => s.habits);
  const completions = useHabitStore((s) => s.completions);
  const updateHabit = useHabitStore((s) => s.updateHabit);
  const archiveHabit = useHabitStore((s) => s.archiveHabit);
  const deleteHabitAndHistory = useHabitStore((s) => s.deleteHabitAndHistory);
  const reorderHabits = useHabitStore((s) => s.reorderHabits);

  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deletingHabit, setDeletingHabit] = useState<Habit | null>(null);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [eraseArchivedTarget, setEraseArchivedTarget] = useState<Habit | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const activeHabits = useMemo(
    () => habits.filter((h) => h.archivedDate === null).sort((a, b) => a.order - b.order),
    [habits]
  );

  const archivedHabits = useMemo(
    () => habits.filter((h) => h.archivedDate !== null).sort((a, b) => a.order - b.order),
    [habits]
  );

  const streakByHabitId = useMemo(() => {
    const map = new Map<string, { currentStreak: number; longestStreak: number }>();
    for (const h of habits) {
      const dates = getCompletedDatesForHabit(h.id, completions);
      map.set(h.id, calculateHabitStreaks(h, dates, today));
    }
    return map;
  }, [habits, completions, today]);

  const moveHabit = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= activeHabits.length) return;
    const nextOrder = activeHabits.map((h) => h.id);
    const [removed] = nextOrder.splice(index, 1);
    if (!removed) return;
    nextOrder.splice(targetIndex, 0, removed);
    void reorderHabits(storage, nextOrder);
  };

  const handleDropOn = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const ids = activeHabits.map((h) => h.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedId(null);
      return;
    }
    const [moved] = ids.splice(fromIdx, 1);
    if (moved) {
      ids.splice(toIdx, 0, moved);
      void reorderHabits(storage, ids);
    }
    setDraggedId(null);
  };

  const handleEditSubmit = async (values: {
    name: string;
    emoji: string;
    color: HabitColorId;
  }) => {
    if (!editingHabit) return;
    await updateHabit(storage, editingHabit.id, values);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">Habits</h1>
          <p className="mt-1 text-sm text-text-muted">
            Every habit is tracked daily. Drag or use arrows to arrange your checklist order.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddHabitClick}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-[rgb(var(--color-on-accent))] shadow-soft transition hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          Add habit
        </button>
      </header>

      {/* Active Habits */}
      <section aria-label="Active habits" className="space-y-2.5">
        {activeHabits.length === 0 ? (
          <EmptyState
            title="No active habits"
            description="Create a daily habit to start tracking your progress."
            action={
              <button
                type="button"
                onClick={onAddHabitClick}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-[rgb(var(--color-on-accent))] transition hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" />
                Add your first habit
              </button>
            }
          />
        ) : (
          activeHabits.map((habit, index) => {
            const colorHex = getHabitColorHex(habit.color, resolvedTheme);
            const streaks = streakByHabitId.get(habit.id) ?? {
              currentStreak: 0,
              longestStreak: 0,
            };

            return (
              <div
                key={habit.id}
                draggable
                onDragStart={() => setDraggedId(habit.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOn(habit.id)}
                onDragEnd={() => setDraggedId(null)}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-surface p-3.5 shadow-soft transition sm:flex-nowrap sm:p-4 ${
                  draggedId === habit.id
                    ? 'border-accent opacity-60'
                    : 'border-border hover:border-border-strong'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    aria-hidden="true"
                    title="Drag to reorder"
                    className="hidden cursor-grab text-text-subtle active:cursor-grabbing sm:inline-flex"
                  >
                    <GripVertical className="h-5 w-5" />
                  </span>

                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: colorHex }}
                  />

                  <span className="text-2xl leading-none" aria-hidden="true">
                    {habit.emoji}
                  </span>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/habits/${habit.id}`}
                      className="block truncate text-sm font-semibold text-text hover:text-accent-text sm:text-base"
                    >
                      {habit.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-text-muted">
                      Started {formatShortDate(habit.createdDate)} · Current streak{' '}
                      <span className="font-semibold tabular-nums text-text">
                        {streaks.currentStreak}d
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveHabit(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${habit.name} up`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-text-muted transition hover:bg-surface-muted hover:text-text disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveHabit(index, 1)}
                    disabled={index === activeHabits.length - 1}
                    aria-label={`Move ${habit.name} down`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-text-muted transition hover:bg-surface-muted hover:text-text disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingHabit(habit)}
                    aria-label={`Edit ${habit.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-text-muted transition hover:bg-surface-muted hover:text-text"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingHabit(habit)}
                    aria-label={`Delete ${habit.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-text-muted transition hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <Link
                    to={`/habits/${habit.id}`}
                    aria-label={`View details for ${habit.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-text-muted transition hover:bg-surface-muted hover:text-text"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Archived Habits (Collapsed by default) */}
      {archivedHabits.length > 0 && (
        <section
          aria-label="Archived habits"
          className="rounded-2xl border border-border bg-surface shadow-soft"
        >
          <button
            type="button"
            onClick={() => setArchivedOpen((prev) => !prev)}
            aria-expanded={archivedOpen}
            className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left transition hover:bg-surface-muted/40 sm:px-5"
          >
            <div className="flex items-center gap-2.5">
              <Archive className="h-4 w-4 text-text-muted" />
              <span className="text-sm font-semibold text-text">
                Archived habits ({archivedHabits.length})
              </span>
            </div>
            {archivedOpen ? (
              <ChevronDown className="h-4 w-4 text-text-muted" />
            ) : (
              <ChevronRight className="h-4 w-4 text-text-muted" />
            )}
          </button>

          {archivedOpen && (
            <div className="divide-y divide-border border-t border-border">
              {archivedHabits.map((habit) => (
                <div
                  key={habit.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-xl opacity-75">{habit.emoji}</span>
                    <div className="min-w-0">
                      <Link
                        to={`/habits/${habit.id}`}
                        className="block truncate text-sm font-medium text-text hover:text-accent-text"
                      >
                        {habit.name}
                      </Link>
                      <p className="text-xs text-text-muted">
                        Active {formatShortDate(habit.createdDate)} –{' '}
                        {habit.archivedDate ? formatShortDate(habit.archivedDate) : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEraseArchivedTarget(habit)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-danger/30 bg-danger/5 px-3 text-xs font-semibold text-danger transition hover:bg-danger/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Erase permanently
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Edit Modal */}
      <HabitFormModal
        open={Boolean(editingHabit)}
        onClose={() => setEditingHabit(null)}
        existingHabits={habits}
        editingHabit={editingHabit}
        onSubmit={handleEditSubmit}
      />

      {/* Delete / Archive Modal */}
      <DeleteHabitModal
        habit={deletingHabit}
        onClose={() => setDeletingHabit(null)}
        onKeepHistory={async (habit) => {
          await archiveHabit(storage, habit.id, today);
        }}
        onEraseEverything={async (habit) => {
          await deleteHabitAndHistory(storage, habit.id);
        }}
      />

      {/* Erase Archived Confirmation Modal */}
      <Modal
        open={Boolean(eraseArchivedTarget)}
        onClose={() => setEraseArchivedTarget(null)}
        title={`Erase "${eraseArchivedTarget?.name ?? ''}" permanently?`}
        description="This will remove the archived habit and all of its historical completion records from past reports."
      >
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setEraseArchivedTarget(null)}
            className="min-h-[44px] rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!eraseArchivedTarget) return;
              void deleteHabitAndHistory(storage, eraseArchivedTarget.id).then(() =>
                setEraseArchivedTarget(null)
              );
            }}
            className="min-h-[44px] rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:opacity-90"
          >
            Erase permanently
          </button>
        </div>
      </Modal>
    </div>
  );
}
