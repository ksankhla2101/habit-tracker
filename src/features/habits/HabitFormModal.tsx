import { Check } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../../components/Modal';
import {
  HABIT_COLORS,
  HABIT_EMOJIS,
  MAX_HABIT_NAME_LENGTH,
  getHabitColorHex,
} from '../../config/constants';
import { useResolvedTheme } from '../../hooks/useResolvedTheme';
import type { Habit, HabitColorId } from '../../types/models';

interface HabitFormModalProps {
  open: boolean;
  onClose: () => void;
  existingHabits: Habit[];
  editingHabit?: Habit | null;
  onSubmit: (values: { name: string; emoji: string; color: HabitColorId }) => Promise<void>;
}

export function HabitFormModal({
  open,
  onClose,
  existingHabits,
  editingHabit,
  onSubmit,
}: HabitFormModalProps) {
  const resolvedTheme = useResolvedTheme();
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState<string>(HABIT_EMOJIS[0]!);
  const [color, setColor] = useState<HabitColorId>('teal');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingHabit) {
      setName(editingHabit.name);
      setEmoji(editingHabit.emoji);
      setColor(editingHabit.color);
    } else {
      setName('');
      setEmoji(HABIT_EMOJIS[0]!);
      setColor('teal');
    }
    setError(null);
    setIsSubmitting(false);
  }, [open, editingHabit]);

  const validateName = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return 'Please enter a habit name.';
    }
    if (trimmed.length > MAX_HABIT_NAME_LENGTH) {
      return `Habit name must be ${MAX_HABIT_NAME_LENGTH} characters or fewer.`;
    }
    const normalized = trimmed.toLowerCase();
    const duplicate = existingHabits.some(
      (h) =>
        h.archivedDate === null &&
        h.id !== editingHabit?.id &&
        h.name.trim().toLowerCase() === normalized
    );
    if (duplicate) {
      return 'An active habit with this name already exists.';
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateName(name);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        emoji: emoji.trim() || '✨',
        color,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save habit.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingHabit ? 'Edit habit' : 'New daily habit'}
      description={
        editingHabit
          ? 'Renaming or updating applies across your history and reports.'
          : 'Every habit is tracked daily starting from today.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="habit-name-input" className="text-sm font-medium text-text">
              Habit name
            </label>
            <span className="text-xs tabular-nums text-text-subtle">
              {name.trim().length}/{MAX_HABIT_NAME_LENGTH}
            </span>
          </div>
          <input
            id="habit-name-input"
            type="text"
            value={name}
            maxLength={MAX_HABIT_NAME_LENGTH}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g., Drink 2L water"
            autoFocus
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? 'habit-name-error' : undefined}
            className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
          />
          {error && (
            <p id="habit-name-error" role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {error}
            </p>
          )}
        </div>

        <div>
          <span className="block text-sm font-medium text-text">Icon</span>
          <div className="mt-2 grid grid-cols-6 gap-2 sm:grid-cols-9">
            {HABIT_EMOJIS.map((item) => {
              const selected = emoji === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  aria-label={`Select emoji ${item}`}
                  aria-pressed={selected}
                  className={`flex h-11 items-center justify-center rounded-xl border text-lg transition ${
                    selected
                      ? 'border-accent bg-accent-soft shadow-soft'
                      : 'border-border bg-bg hover:bg-surface-muted'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-text">Color</span>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {HABIT_COLORS.map((option) => {
              const hex = getHabitColorHex(option.id, resolvedTheme);
              const selected = color === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setColor(option.id)}
                  aria-label={`Select color ${option.label}`}
                  aria-pressed={selected}
                  title={option.label}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition ${
                    selected ? 'scale-105 border-text' : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {selected && (
                    <Check
                      className={`h-4 w-4 ${
                        resolvedTheme === 'dark' ? 'text-slate-950' : 'text-white'
                      }`}
                      strokeWidth={3}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text transition hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[44px] rounded-xl bg-accent px-5 text-sm font-semibold text-[rgb(var(--color-on-accent))] transition hover:bg-accent-hover disabled:opacity-60"
          >
            {isSubmitting ? 'Saving…' : editingHabit ? 'Save changes' : 'Add habit'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
