import { useEffect, useState } from 'react';
import { getCurrentTimeHHmm, getTodayDateString } from '../lib/dates';
import type { LocalDateString } from '../types/models';

export interface ClockState {
  today: LocalDateString;
  currentTime: string;
}

/**
 * Tracks the local calendar date and HH:mm time, updating automatically
 * on midnight rollover, tab focus, and visibility changes.
 */
export function useCurrentDate(): ClockState {
  const [clock, setClock] = useState<ClockState>(() => ({
    today: getTodayDateString(),
    currentTime: getCurrentTimeHHmm(),
  }));

  useEffect(() => {
    const sync = () => {
      const nextToday = getTodayDateString();
      const nextTime = getCurrentTimeHHmm();
      setClock((prev) =>
        prev.today === nextToday && prev.currentTime === nextTime
          ? prev
          : { today: nextToday, currentTime: nextTime }
      );
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        sync();
      }
    };

    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', handleVisibility);
    const intervalId = window.setInterval(sync, 20_000);

    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(intervalId);
    };
  }, []);

  return clock;
}
