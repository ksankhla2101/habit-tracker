import { Archive, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '../../components/Modal';
import type { Habit } from '../../types/models';

interface DeleteHabitModalProps {
  habit: Habit | null;
  onClose: () => void;
  onKeepHistory: (habit: Habit) => Promise<void>;
  onEraseEverything: (habit: Habit) => Promise<void>;
}

export function DeleteHabitModal({
  habit,
  onClose,
  onKeepHistory,
  onEraseEverything,
}: DeleteHabitModalProps) {
  const [busy, setBusy] = useState<'archive' | 'erase' | null>(null);

  if (!habit) return null;

  const handleKeepHistory = async () => {
    setBusy('archive');
    try {
      await onKeepHistory(habit);
      onClose();
    } finally {
      setBusy(null);
    }
  };

  const handleErase = async () => {
    setBusy('erase');
    try {
      await onEraseEverything(habit);
      onClose();
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      open={Boolean(habit)}
      onClose={onClose}
      title={`Remove "${habit.name}"?`}
      description="Choose what should happen to your past tracking history for this habit."
    >
      <div className="space-y-3">
        <button
          type="button"
          disabled={busy !== null}
          onClick={handleKeepHistory}
          className="flex min-h-[56px] w-full items-start gap-3.5 rounded-xl border border-border bg-bg p-3.5 text-left transition hover:border-accent hover:bg-accent-soft/40 disabled:opacity-60"
        >
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <Archive className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold text-text">
              {busy === 'archive' ? 'Archiving…' : 'Keep history'}
            </div>
            <p className="mt-0.5 text-xs text-text-muted">
              Hides this habit from today onward while keeping past months and reports accurate.
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onClick={handleErase}
          className="flex min-h-[56px] w-full items-start gap-3.5 rounded-xl border border-border bg-bg p-3.5 text-left transition hover:border-danger hover:bg-danger/10 disabled:opacity-60"
        >
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
            <Trash2 className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold text-danger">
              {busy === 'erase' ? 'Erasing…' : 'Erase everything'}
            </div>
            <p className="mt-0.5 text-xs text-text-muted">
              Permanently deletes this habit and every completion entry ever recorded for it.
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onClick={onClose}
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text transition hover:bg-surface-muted"
        >
          Cancel — keep this habit active
        </button>
      </div>
    </Modal>
  );
}
