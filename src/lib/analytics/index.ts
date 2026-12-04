import type {
  Completion,
  DailyProgressPoint,
  Habit,
  HabitMonthStats,
  LocalDateString,
  MonthlyAnalyticsReport,
  YearMonthString,
} from '../../types/models';
import {
  enumerateDates,
  getMonthBounds,
  getPreviousYearMonth,
  getYearMonth,
} from '../dates';
import {
  buildCompletionSet,
  calculateHabitStreaks,
  completionKey,
  getCompletedDatesForHabit,
  isHabitActiveOnDate,
} from '../streaks';

export function getAvailableMonths(
  habits: Habit[],
  completions: Completion[],
  today: LocalDateString
): YearMonthString[] {
  const currentYm = getYearMonth(today);
  let earliestYm = currentYm;

  for (const habit of habits) {
    const ym = getYearMonth(habit.createdDate);
    if (ym < earliestYm) {
      earliestYm = ym;
    }
  }

  for (const completion of completions) {
    const ym = getYearMonth(completion.date);
    if (ym < earliestYm) {
      earliestYm = ym;
    }
  }

  const months: YearMonthString[] = [];
  let cursor = earliestYm;
  while (cursor <= currentYm) {
    months.push(cursor);
    const [yearStr, monthStr] = cursor.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    cursor = `${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}`;
  }

  return months;
}

function buildCoreMonthlyStats(
  month: YearMonthString,
  habits: Habit[],
  completions: Completion[],
  today: LocalDateString
): Omit<MonthlyAnalyticsReport, 'previousMonthRate' | 'previousMonthDelta'> {
  const currentYm = getYearMonth(today);
  const { start, end } = getMonthBounds(month);
  const isFinalized = month < currentYm;
  const evaluationEndDate = month < currentYm ? end : month === currentYm ? today : addEmptyEnd(start);
  const evaluatedDays = evaluationEndDate >= start ? enumerateDates(start, evaluationEndDate) : [];

  const completionSet = buildCompletionSet(completions);
  const sortedHabits = [...habits].sort((a, b) => a.order - b.order);

  const habitStats: HabitMonthStats[] = [];

  for (const habit of sortedHabits) {
    let activeDays = 0;
    let completedDays = 0;

    for (const day of evaluatedDays) {
      if (isHabitActiveOnDate(habit, day)) {
        activeDays += 1;
        if (completionSet.has(completionKey(habit.id, day))) {
          completedDays += 1;
        }
      }
    }

    if (activeDays === 0) {
      continue;
    }

    const incompleteDays = activeDays - completedDays;
    const rate = activeDays > 0 ? completedDays / activeDays : null;
    const completedForHabit = getCompletedDatesForHabit(habit.id, completions);
    const streaks = calculateHabitStreaks(habit, completedForHabit, today);

    habitStats.push({
      habit,
      activeDays,
      completedDays,
      incompleteDays,
      rate,
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
    });
  }

  let totalCompleted = 0;
  let totalIncomplete = 0;
  for (const stat of habitStats) {
    totalCompleted += stat.completedDays;
    totalIncomplete += stat.incompleteDays;
  }

  const denominator = totalCompleted + totalIncomplete;
  const overallRate = denominator > 0 ? totalCompleted / denominator : null;
  const totalHabitsTracked = habitStats.length;

  // Best-performing: top 3 by rate (>= 70%), ties broken by longer streak.
  const bestPerforming = [...habitStats]
    .filter((s): s is HabitMonthStats & { rate: number } => s.rate !== null && s.rate >= 0.7)
    .sort((a, b) => {
      if (b.rate !== a.rate) return b.rate - a.rate;
      if (b.longestStreak !== a.longestStreak) return b.longestStreak - a.longestStreak;
      if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
      return b.completedDays - a.completedDays;
    })
    .slice(0, 3);

  const bestIds = new Set(bestPerforming.map((s) => s.habit.id));

  // Needs improvement: up to 3 habits with rate < 70%, lowest first, disjoint from Best.
  const needsImprovement = [...habitStats]
    .filter(
      (s): s is HabitMonthStats & { rate: number } =>
        s.rate !== null && s.rate < 0.7 && !bestIds.has(s.habit.id)
    )
    .sort((a, b) => {
      if (a.rate !== b.rate) return a.rate - b.rate;
      return a.completedDays - b.completedDays;
    })
    .slice(0, 3);

  const dailySeries: DailyProgressPoint[] = evaluatedDays.map((date) => {
    let activeCount = 0;
    let completedCount = 0;

    for (const habit of sortedHabits) {
      if (isHabitActiveOnDate(habit, date)) {
        activeCount += 1;
        if (completionSet.has(completionKey(habit.id, date))) {
          completedCount += 1;
        }
      }
    }

    const dayOfMonth = Number(date.slice(8, 10));
    return {
      date,
      dayOfMonth,
      label: String(dayOfMonth),
      activeCount,
      completedCount,
      rate: activeCount > 0 ? Math.round((completedCount / activeCount) * 100) : null,
    };
  });

  const hasAnyData = totalHabitsTracked > 0;

  return {
    month,
    isFinalized,
    evaluationEndDate,
    hasAnyData,
    totalHabitsTracked,
    totalCompleted,
    totalIncomplete,
    overallRate,
    habitStats,
    bestPerforming,
    needsImprovement,
    dailySeries,
  };
}

function addEmptyEnd(start: LocalDateString): LocalDateString {
  // Returns a string strictly less than `start` so enumerateDates returns [].
  return start.slice(0, 8) + '00';
}

export function buildMonthlyReport(
  month: YearMonthString,
  habits: Habit[],
  completions: Completion[],
  today: LocalDateString
): MonthlyAnalyticsReport {
  const core = buildCoreMonthlyStats(month, habits, completions, today);
  const prevMonth = getPreviousYearMonth(month);
  const prevCore = buildCoreMonthlyStats(prevMonth, habits, completions, today);

  const previousMonthRate = prevCore.hasAnyData ? prevCore.overallRate : null;
  const previousMonthDelta =
    core.overallRate !== null && previousMonthRate !== null
      ? core.overallRate - previousMonthRate
      : null;

  return {
    ...core,
    previousMonthRate,
    previousMonthDelta,
  };
}

export function formatPercent(rate: number | null, decimals = 0): string {
  if (rate === null || Number.isNaN(rate)) return '—';
  return `${(rate * 100).toFixed(decimals)}%`;
}
