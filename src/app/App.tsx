import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { SYNC_CHANNEL_NAME } from '../config/constants';
import { AnalyticsPage } from '../features/analytics/AnalyticsPage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { HabitDetailPage } from '../features/habits/HabitDetailPage';
import { HabitFormModal } from '../features/habits/HabitFormModal';
import { HabitsPage } from '../features/habits/HabitsPage';
import { OnboardingModal } from '../features/onboarding/OnboardingModal';
import { SettingsPage } from '../features/settings/SettingsPage';
import { useCurrentDate } from '../hooks/useCurrentDate';
import { useResolvedTheme } from '../hooks/useResolvedTheme';
import { useHabitStore } from '../store/useHabitStore';
import { AuthProvider } from './AuthProvider';
import { StorageProvider, useStorage } from './StorageProvider';

function AppShell() {
  const storage = useStorage();
  const { today } = useCurrentDate();
  useResolvedTheme();

  const isLoading = useHabitStore((s) => s.isLoading);
  const isHydrated = useHabitStore((s) => s.isHydrated);
  const habits = useHabitStore((s) => s.habits);
  const settings = useHabitStore((s) => s.settings);
  const hydrate = useHabitStore((s) => s.hydrate);
  const createHabit = useHabitStore((s) => s.createHabit);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const persistRequestedRef = useRef(false);

  // Initial hydration + navigator.storage.persist()
  useEffect(() => {
    void hydrate(storage);

    if (!persistRequestedRef.current) {
      persistRequestedRef.current = true;
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        void navigator.storage.persist().catch(() => {
          // Ignore environments where storage persistence is unsupported
        });
      }
    }
  }, [hydrate, storage]);

  // Multi-tab sync via BroadcastChannel & window focus
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = () => {
          void hydrate(storage);
        };
      } catch {
        channel = null;
      }
    }

    const handleFocus = () => {
      void hydrate(storage);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void hydrate(storage);
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      channel?.close();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [hydrate, storage]);

  if (isLoading && !isHydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg text-text">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          <p className="mt-3 text-sm text-text-muted">Loading your habits…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Layout onAddHabitClick={() => setAddModalOpen(true)}>
        <Routes>
          <Route
            path="/"
            element={<DashboardPage onAddHabitClick={() => setAddModalOpen(true)} />}
          />
          <Route
            path="/calendar"
            element={<CalendarPage onAddHabitClick={() => setAddModalOpen(true)} />}
          />
          <Route
            path="/habits"
            element={<HabitsPage onAddHabitClick={() => setAddModalOpen(true)} />}
          />
          <Route path="/habits/:habitId" element={<HabitDetailPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>

      <HabitFormModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        existingHabits={habits}
        onSubmit={async (values) => {
          await createHabit(storage, {
            ...values,
            createdDate: today,
          });
        }}
      />

      <OnboardingModal open={isHydrated && !settings.onboardingDone} />
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <StorageProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </StorageProvider>
    </AuthProvider>
  );
}

export default App;
