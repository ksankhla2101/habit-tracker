import { Check, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useStorage } from '../../app/StorageProvider';
import { Modal } from '../../components/Modal';
import { APP_NAME, STARTER_HABITS, getHabitColorHex } from '../../config/constants';
import { useResolvedTheme } from '../../hooks/useResolvedTheme';
import { useHabitStore } from '../../store/useHabitStore';

interface OnboardingModalProps {
  open: boolean;
}

export function OnboardingModal({ open }: OnboardingModalProps) {
  const storage = useStorage();
  const resolvedTheme = useResolvedTheme();
  const completeOnboarding = useHabitStore((s) => s.completeOnboarding);

  const [selectedNames, setSelectedNames] = useState<string[]>(() =>
    STARTER_HABITS.slice(0, 3).map((h) => h.name)
  );
  const [submitting, setSubmitting] = useState(false);

  const toggleStarter = (name: string) => {
    setSelectedNames((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleContinue = async () => {
    setSubmitting(true);
    try {
      const chosen = STARTER_HABITS.filter((h) => selectedNames.includes(h.name));
      await completeOnboarding(storage, chosen);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartBlank = async () => {
    setSubmitting(true);
    try {
      await completeOnboarding(storage, []);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleStartBlank}
      title={`Welcome to ${APP_NAME}`}
      description="Build calm daily consistency. Pick a few starter habits or start with a blank slate."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-xl bg-accent-soft/60 px-3.5 py-3 text-xs text-accent-text">
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>
            Everything is stored locally on your device. You can edit, reorder, or archive
            habits anytime.
          </span>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
            Suggested starter habits
          </p>
          <div className="grid gap-2">
            {STARTER_HABITS.map((starter) => {
              const selected = selectedNames.includes(starter.name);
              const colorHex = getHabitColorHex(starter.color, resolvedTheme);
              return (
                <button
                  key={starter.name}
                  type="button"
                  onClick={() => toggleStarter(starter.name)}
                  aria-pressed={selected}
                  className={`flex min-h-[50px] w-full items-center gap-3 rounded-xl border px-3.5 py-2 text-left transition ${
                    selected
                      ? 'border-accent bg-accent-soft/40'
                      : 'border-border bg-bg hover:bg-surface-muted'
                  }`}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                    style={{
                      borderColor: selected ? colorHex : 'rgb(var(--color-border-strong))',
                      backgroundColor: selected ? colorHex : 'transparent',
                    }}
                  >
                    {selected && (
                      <Check
                        className={`h-3.5 w-3.5 ${
                          resolvedTheme === 'dark' ? 'text-slate-950' : 'text-white'
                        }`}
                        strokeWidth={3}
                      />
                    )}
                  </span>
                  <span className="text-lg">{starter.emoji}</span>
                  <span className="flex-1 text-sm font-medium text-text">{starter.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={submitting}
            onClick={handleStartBlank}
            className="min-h-[44px] rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text-muted transition hover:bg-surface-muted hover:text-text"
          >
            Start blank
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleContinue}
            className="min-h-[44px] rounded-xl bg-accent px-5 text-sm font-semibold text-[rgb(var(--color-on-accent))] transition hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting
              ? 'Setting up…'
              : selectedNames.length > 0
              ? `Add ${selectedNames.length} habit${selectedNames.length === 1 ? '' : 's'} & start`
              : 'Continue'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
