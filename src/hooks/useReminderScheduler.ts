import { useEffect, useMemo, useState } from 'react';
import { useStorage } from '../app/StorageProvider';
import { APP_NAME } from '../config/constants';
import { buildCompletionSet, completionKey, isHabitActiveOnDate } from '../lib/streaks';
import { useHabitStore } from '../store/useHabitStore';
import type { LocalDateString } from '../types/models';

export type NotificationSupportStatus = 'supported' | 'denied' | 'default' | 'unsupported';

export function getNotificationStatus(): NotificationSupportStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'supported';
  if (Notification.permission === 'denied') return 'denied';
  return 'default';
}

export async function triggerHabitReminderNotification(
  remainingCount: number
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const title = `${APP_NAME} reminder`;
  const body =
    remainingCount === 1
      ? 'You have 1 habit left to check off today.'
      : `You have ${remainingCount} habits left to check off today.`;

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, {
          body,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag: 'daily-habit-reminder',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/icon-192.png',
      tag: 'daily-habit-reminder',
    });
    return true;
  } catch {
    return false;
  }
}

export function useReminderScheduler(today: LocalDateString, currentTime: string) {
  const storage = useStorage();
  const habits = useHabitStore((s) => s.habits);
  const completions = useHabitStore((s) => s.completions);
  const settings = useHabitStore((s) => s.settings);
  const isHydrated = useHabitStore((s) => s.isHydrated);
  const updateSettings = useHabitStore((s) => s.updateSettings);
  const [nudgeDismissedDate, setNudgeDismissedDate] = useState<LocalDateString | null>(null);

  const { activeTodayCount, completedTodayCount } = useMemo(() => {
    const completionSet = buildCompletionSet(completions);
    let active = 0;
    let completed = 0;
    for (const h of habits) {
      if (isHabitActiveOnDate(h, today)) {
        active += 1;
        if (completionSet.has(completionKey(h.id, today))) {
          completed += 1;
        }
      }
    }
    return { activeTodayCount: active, completedTodayCount: completed };
  }, [habits, completions, today]);

  const remainingToday = activeTodayCount - completedTodayCount;

  useEffect(() => {
    if (!isHydrated) return;
    if (!settings.reminderEnabled) return;
    if (remainingToday <= 0) return;
    if (currentTime < settings.reminderTime) return;
    if (settings.lastReminderNotifiedDate === today) return;

    const status = getNotificationStatus();
    if (status !== 'supported') return;

    let cancelled = false;
    void triggerHabitReminderNotification(remainingToday).then((sent) => {
      if (!cancelled && sent) {
        void updateSettings(storage, { lastReminderNotifiedDate: today });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    isHydrated,
    settings.reminderEnabled,
    settings.reminderTime,
    settings.lastReminderNotifiedDate,
    remainingToday,
    currentTime,
    today,
    storage,
    updateSettings,
  ]);

  const notifStatus = getNotificationStatus();
  const pastReminderTime = currentTime >= settings.reminderTime;
  const shouldShowInAppNudge =
    isHydrated &&
    settings.reminderEnabled &&
    remainingToday > 0 &&
    nudgeDismissedDate !== today &&
    (pastReminderTime || notifStatus === 'denied' || notifStatus === 'unsupported');

  return {
    remainingToday,
    shouldShowInAppNudge,
    dismissNudgeToday: () => setNudgeDismissedDate(today),
    notifStatus,
  };
}
