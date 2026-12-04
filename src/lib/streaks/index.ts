import type { Completion, Habit, LocalDateString } from '../../types/models';
import { addDaysToLocalDate, enumerateDates } from '../dates';

export function completionKey(habitId: string, date: LocalDateString): string {
  return `${habitId}::${date}`;
}

/**
 * Active day rule:
 * A habit is active on date D if createdDate <= D AND (archivedDate is null OR D < archivedDate).
 */
export function isHabitActiveOnDate(habit: Habit, date: LocalDateString): boolean {
  if (habit.createdDate > date) return false;
  if (habit.archivedDate !== null && date >= habit.archivedDate) return false;
  return true;
}

export function buildCompletionSet(completions: Completion[]): Set<string> {
  const set = new Set<string>();
  for (const c of completions) {
    set.add(completionKey(c.habitId, c.date));
  }
  return set;
}

export function getCompletedDatesForHabit(
  habitId: string,
  completions: Completion[]
): Set<LocalDateString> {
  const set = new Set<LocalDateString>();
  for (const c of completions) {
    if (c.habitId === habitId) {
      set.add(c.date);
    }
  }
  return set;
}

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
}

/**
 * Per-habit streak:
 * Consecutive completed active days ending today (or yesterday if today is not completed yet).
 * Longest streak evaluates all active days from createdDate up to min(today, dayBefore(archivedDate)).
 */
export function calculateHabitStreaks(
  habit: Habit,
  completedDates: Set<LocalDateString>,
  today: LocalDateString
): StreakResult {
  const effectiveEnd =
    habit.archivedDate !== null && habit.archivedDate <= today
      ? addDaysToLocalDate(habit.archivedDate, -1)
      : today;

  if (effectiveEnd < habit.createdDate) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longestStreak = 0;
  let running = 0;
  const days = enumerateDates(habit.createdDate, effectiveEnd);
  for (const day of days) {
    if (isHabitActiveOnDate(habit, day) && completedDates.has(day)) {
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
      }
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  if (isHabitActiveOnDate(habit, today)) {
    const yesterday = addDaysToLocalDate(today, -1);
    let cursor: LocalDateString | null = null;

    if (completedDates.has(today)) {
      cursor = today;
    } else if (
      yesterday >= habit.createdDate &&
      isHabitActiveOnDate(habit, yesterday) &&
      completedDates.has(yesterday)
    ) {
      cursor = yesterday;
    }

    while (
      cursor !== null &&
      cursor >= habit.createdDate &&
      isHabitActiveOnDate(habit, cursor) &&
      completedDates.has(cursor)
    ) {
      currentStreak += 1;
      cursor = addDaysToLocalDate(cursor, -1);
    }
  }

  return { currentStreak, longestStreak };
}

/**
 * Overall perfect-day streak:
 * Consecutive days where every active habit was completed.
 * Days with zero active habits are skipped (neither increment nor break).
 * If today is not yet perfect, counts back from yesterday so the streak is not broken until the day ends.
 */
export function calculatePerfectDayStreak(
  habits: Habit[],
  completionSet: Set<string>,
  today: LocalDateString
): StreakResult {
  if (habits.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let earliest = habits[0]!.createdDate;
  for (const habit of habits) {
    if (habit.createdDate < earliest) {
      earliest = habit.createdDate;
    }
  }

  if (earliest > today) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const dayStatus = (date: LocalDateString): 'skip' | 'perfect' | 'incomplete' => {
    let activeCount = 0;
    for (const habit of habits) {
      if (isHabitActiveOnDate(habit, date)) {
        activeCount += 1;
        if (!completionSet.has(completionKey(habit.id, date))) {
          return 'incomplete';
        }
      }
    }
    return activeCount === 0 ? 'skip' : 'perfect';
  };

  let longestStreak = 0;
  let running = 0;
  const allDays = enumerateDates(earliest, today);
  for (const day of allDays) {
    const status = dayStatus(day);
    if (status === 'skip') continue;
    if (status === 'perfect') {
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
      }
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  const todayStatus = dayStatus(today);
  if (todayStatus === 'perfect') {
    currentStreak += 1;
  }

  let cursor = addDaysToLocalDate(today, -1);
  while (cursor >= earliest) {
    const status = dayStatus(cursor);
    if (status === 'skip') {
      cursor = addDaysToLocalDate(cursor, -1);
      continue;
    }
    if (status === 'perfect') {
      currentStreak += 1;
      cursor = addDaysToLocalDate(cursor, -1);
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak };
}
