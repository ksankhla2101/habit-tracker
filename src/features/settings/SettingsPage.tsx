import { Bell, Database, Monitor, Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../app/AuthProvider';
import { useStorage } from '../../app/StorageProvider';
import { Modal } from '../../components/Modal';
import { getNotificationStatus } from '../../hooks/useReminderScheduler';
import { useHabitStore } from '../../store/useHabitStore';
import type { ThemeMode } from '../../types/models';

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

export function SettingsPage() {
  const storage = useStorage();
  const { currentUser } = useAuth();
  const settings = useHabitStore((s) => s.settings);
  const updateSettings = useHabitStore((s) => s.updateSettings);
  const loadSampleData = useHabitStore((s) => s.loadSampleData);
  const clearAllData = useHabitStore((s) => s.clearAllData);

  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [busyAction, setBusyAction] = useState<'sample' | 'clear' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [permissionNotice, setPermissionNotice] = useState<string | null>(null);

  const notifStatus = getNotificationStatus();

  const handleToggleReminder = async () => {
    const nextEnabled = !settings.reminderEnabled;

    if (!nextEnabled) {
      setPermissionNotice(null);
      await updateSettings(storage, { reminderEnabled: false });
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissionNotice(
        'Browser notifications are not supported on this device. You will still see a gentle in-app reminder nudge.'
      );
      await updateSettings(storage, { reminderEnabled: true });
      return;
    }

    if (Notification.permission === 'granted') {
      setPermissionNotice('Browser notifications are enabled for daily reminders.');
      await updateSettings(storage, { reminderEnabled: true });
      return;
    }

    if (Notification.permission === 'denied') {
      setPermissionNotice(
        'Notifications are currently blocked in your browser settings. The app will fall back to an in-app nudge instead.'
      );
      await updateSettings(storage, { reminderEnabled: true });
      return;
    }

    try {
      const result = await Notification.requestPermission();
      if (result === 'granted') {
        setPermissionNotice('Browser notifications are enabled for daily reminders.');
      } else {
        setPermissionNotice(
          'Notification permission was not granted. An in-app reminder nudge will be shown instead.'
        );
      }
      await updateSettings(storage, { reminderEnabled: true });
    } catch {
      setPermissionNotice(
        'Could not request notification permission. An in-app reminder nudge will be shown instead.'
      );
      await updateSettings(storage, { reminderEnabled: true });
    }
  };

  const handleLoadSample = async () => {
    setBusyAction('sample');
    try {
      await loadSampleData(storage);
      setSampleModalOpen(false);
      setFeedback('Demo data loaded (3 months of sample habit history).');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearAll = async () => {
    if (clearConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setBusyAction('clear');
    try {
      await clearAllData(storage);
      setClearModalOpen(false);
      setClearConfirmText('');
      setFeedback('All local data has been erased.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-text-muted">
          Customize appearance, daily reminders, and local device data.
        </p>
      </header>

      {feedback && (
        <div
          role="status"
          className="animate-soft-fade rounded-2xl border border-accent/30 bg-accent-soft/50 px-4 py-3 text-sm font-medium text-accent-text"
        >
          {feedback}
        </div>
      )}

      {/* Appearance */}
      <section
        aria-label="Appearance settings"
        className="rounded-2xl border border-border bg-surface p-5 shadow-soft"
      >
        <h2 className="text-base font-semibold text-text">Theme</h2>
        <p className="mt-1 text-sm text-text-muted">
          Match your system appearance or choose light or dark mode.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
            const active = settings.theme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => void updateSettings(storage, { theme: value })}
                aria-pressed={active}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition ${
                  active
                    ? 'border-accent bg-accent-soft text-accent-text'
                    : 'border-border bg-bg text-text-muted hover:bg-surface-muted hover:text-text'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Reminder */}
      <section
        aria-label="Daily reminder settings"
        className="rounded-2xl border border-border bg-surface p-5 shadow-soft"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text">Daily reminder</h2>
              <p className="mt-0.5 text-sm text-text-muted">
                One gentle reminder if you still have unchecked habits.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.reminderEnabled}
            aria-label="Enable daily reminder"
            onClick={() => void handleToggleReminder()}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition ${
              settings.reminderEnabled ? 'bg-accent' : 'bg-surface-muted border border-border-strong'
            }`}
          >
            <span
              className={`h-6 w-6 rounded-full bg-white shadow-soft transition-transform ${
                settings.reminderEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
          <label htmlFor="reminder-time-input" className="text-sm font-medium text-text">
            Reminder time
          </label>
          <input
            id="reminder-time-input"
            type="time"
            value={settings.reminderTime}
            disabled={!settings.reminderEnabled}
            onChange={(e) =>
              void updateSettings(storage, {
                reminderTime: e.target.value || '20:00',
                lastReminderNotifiedDate: null,
              })
            }
            className="min-h-[44px] rounded-xl border border-border bg-bg px-3 text-sm font-medium text-text disabled:opacity-50"
          />
        </div>

        <p className="mt-3 text-xs text-text-subtle">
          Reminders work while the app is open or installed on your device.
        </p>

        {(permissionNotice ||
          (settings.reminderEnabled &&
            (notifStatus === 'denied' || notifStatus === 'unsupported'))) && (
          <div
            role="status"
            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
              notifStatus === 'supported'
                ? 'border-accent/30 bg-accent-soft/50 text-accent-text'
                : 'border-warning/30 bg-warning/10 text-text'
            }`}
          >
            {permissionNotice ??
              (notifStatus === 'denied'
                ? 'Browser notifications are blocked in site permissions. An in-app nudge will remind you on the Dashboard instead.'
                : 'Notifications are unavailable in this browser. An in-app nudge will remind you on the Dashboard instead.')}
          </div>
        )}
      </section>

      {/* Data & Demo */}
      <section
        aria-label="Data management"
        className="rounded-2xl border border-border bg-surface p-5 shadow-soft space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-text">Data & testing</h2>
          <p className="mt-1 text-sm text-text-muted">
            Populate demo history to preview charts or clear all local records.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setSampleModalOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-bg px-4 text-sm font-medium text-text transition hover:bg-surface-muted"
          >
            <Database className="h-4 w-4 text-accent-text" />
            Load sample data
          </button>

          <button
            type="button"
            onClick={() => {
              setClearConfirmText('');
              setClearModalOpen(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 text-sm font-medium text-danger transition hover:bg-danger/15"
          >
            <Trash2 className="h-4 w-4" />
            Clear all data
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-text-subtle">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-accent-text" />
            Your data is stored only on this device.
          </span>
          <span>Account: {currentUser.displayName}</span>
        </div>
      </section>

      {/* Load Sample Data Confirmation */}
      <Modal
        open={sampleModalOpen}
        onClose={() => setSampleModalOpen(false)}
        title="Load demo sample data?"
        description="This adds 3 months of demo history for 6 sample habits (including a mid-month habit and an archived habit) so you can explore Analytics and streaks."
      >
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setSampleModalOpen(false)}
            className="min-h-[44px] rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busyAction === 'sample'}
            onClick={() => void handleLoadSample()}
            className="min-h-[44px] rounded-xl bg-accent px-4 text-sm font-semibold text-[rgb(var(--color-on-accent))] hover:bg-accent-hover disabled:opacity-60"
          >
            {busyAction === 'sample' ? 'Loading…' : 'Add demo data'}
          </button>
        </div>
      </Modal>

      {/* Clear All Data Confirmation */}
      <Modal
        open={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title="Erase all local data?"
        description="This permanently deletes all habits, completion history, daily notes, and settings from this browser. This cannot be undone."
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="confirm-delete-input" className="block text-xs font-medium text-text-muted">
              Type <span className="font-bold text-text">DELETE</span> to confirm
            </label>
            <input
              id="confirm-delete-input"
              type="text"
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              placeholder="DELETE"
              className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text focus:border-danger focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setClearModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-surface-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                clearConfirmText.trim().toUpperCase() !== 'DELETE' || busyAction === 'clear'
              }
              onClick={() => void handleClearAll()}
              className="min-h-[44px] rounded-xl bg-danger px-4 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
            >
              {busyAction === 'clear' ? 'Erasing…' : 'Clear everything'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
