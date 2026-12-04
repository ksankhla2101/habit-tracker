import { LOCAL_USER_ID } from '../../config/constants';
import type { Completion, DailyNote, Habit, LocalDateString } from '../../types/models';
import { addDaysToLocalDate, enumerateDates, getMonthBounds, getPreviousYearMonth, getYearMonth } from '../dates';
import { isHabitActiveOnDate } from '../streaks';

export interface SampleDataset {
  habits: Habit[];
  completions: Completion[];
  notes: DailyNote[];
}

/**
 * Generates ~3 months of realistic history for 6 habits:
 * - Varied completion rates (high, medium, lower)
 * - One habit created mid-current-month
 * - One habit archived mid-previous-month
 */
export function generateSampleData(today: LocalDateString): SampleDataset {
  const currentYm = getYearMonth(today);
  const prevYm = getPreviousYearMonth(currentYm);
  const twoMonthsAgoYm = getPreviousYearMonth(prevYm);

  const twoMonthsAgoStart = getMonthBounds(twoMonthsAgoYm).start;
  const prevMonthBounds = getMonthBounds(prevYm);
  const currentMonthStart = getMonthBounds(currentYm).start;

  // Mid-month dates (safe for every month including February)
  const midPrevMonth = `${prevYm}-15`;
  const todayDayNum = Number(today.slice(8, 10));
  const midCurrentMonth =
    todayDayNum >= 10 ? `${currentYm}-08` : addDaysToLocalDate(today, -Math.min(todayDayNum - 1, 2));

  const habits: Habit[] = [
    {
      id: 'sample-water',
      name: 'Drink 2L water',
      emoji: '💧',
      color: 'sky',
      order: 0,
      createdDate: twoMonthsAgoStart,
      archivedDate: null,
      userId: LOCAL_USER_ID,
    },
    {
      id: 'sample-read',
      name: 'Read 20 minutes',
      emoji: '📖',
      color: 'indigo',
      order: 1,
      createdDate: twoMonthsAgoStart,
      archivedDate: null,
      userId: LOCAL_USER_ID,
    },
    {
      id: 'sample-exercise',
      name: 'Morning movement',
      emoji: '🏃',
      color: 'emerald',
      order: 2,
      createdDate: twoMonthsAgoStart,
      archivedDate: null,
      userId: LOCAL_USER_ID,
    },
    {
      id: 'sample-meditate',
      name: 'Meditate 10 min',
      emoji: '🧘',
      color: 'violet',
      order: 3,
      createdDate: twoMonthsAgoStart,
      archivedDate: null,
      userId: LOCAL_USER_ID,
    },
    {
      id: 'sample-journal',
      name: 'Evening reflection',
      emoji: '✍️',
      color: 'amber',
      order: 4,
      createdDate: midCurrentMonth <= today ? midCurrentMonth : currentMonthStart,
      archivedDate: null,
      userId: LOCAL_USER_ID,
    },
    {
      id: 'sample-sugar',
      name: 'No late-night snacks',
      emoji: '🥗',
      color: 'rose',
      order: 5,
      createdDate: twoMonthsAgoStart,
      archivedDate: midPrevMonth <= prevMonthBounds.end ? midPrevMonth : prevMonthBounds.end,
      userId: LOCAL_USER_ID,
    },
  ];

  // Target approximate completion ratios per habit (deterministic pseudo-random)
  const targetRates: Record<string, number> = {
    'sample-water': 0.9,
    'sample-read': 0.78,
    'sample-exercise': 0.62,
    'sample-meditate': 0.48,
    'sample-journal': 0.85,
    'sample-sugar': 0.72,
  };

  const completions: Completion[] = [];
  const allDays = enumerateDates(twoMonthsAgoStart, today);

  allDays.forEach((date, dayIdx) => {
    // Keep today partially complete so user can still interact & test reminders
    if (date === today) {
      completions.push({ habitId: 'sample-water', date, userId: LOCAL_USER_ID });
      completions.push({ habitId: 'sample-read', date, userId: LOCAL_USER_ID });
      return;
    }

    habits.forEach((habit, habitIdx) => {
      if (!isHabitActiveOnDate(habit, date)) return;

      const rate = targetRates[habit.id] ?? 0.7;
      // Deterministic hash in [0, 1)
      const seed = ((dayIdx + 1) * 37 + (habitIdx + 3) * 19 + date.charCodeAt(9) * 11) % 100;
      const threshold = Math.round(rate * 100);

      // Ensure a clean recent streak for water & read
      const daysFromToday = allDays.length - 1 - dayIdx;
      const forceRecentStreak =
        (habit.id === 'sample-water' && daysFromToday <= 8) ||
        (habit.id === 'sample-read' && daysFromToday <= 5);

      if (forceRecentStreak || seed < threshold) {
        completions.push({
          habitId: habit.id,
          date,
          userId: LOCAL_USER_ID,
        });
      }
    });
  });

  const sampleNoteEntries: Array<{ offsetFromToday: number; text: string }> = [
    { offsetFromToday: -1, text: 'Felt energized after morning movement and staying hydrated.' },
    { offsetFromToday: -3, text: 'Quiet evening, finished two chapters before bed.' },
    { offsetFromToday: -7, text: 'Busy week, kept the core habits going even on tight days.' },
    { offsetFromToday: -18, text: 'Noticed better focus when meditating right after breakfast.' },
  ];

  const notes: DailyNote[] = sampleNoteEntries
    .map((entry) => {
      const date = addDaysToLocalDate(today, entry.offsetFromToday);
      return {
        date,
        text: entry.text,
        updatedAt: Date.now(),
        userId: LOCAL_USER_ID,
      };
    })
    .filter((note) => note.date >= twoMonthsAgoStart && note.date <= today);

  return { habits, completions, notes };
}
