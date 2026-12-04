import { describe, expect, it } from 'vitest';
import type { Completion, Habit } from '../../types/models';
import { buildMonthlyReport, formatPercent, getAvailableMonths } from './index';

function makeHabit(overrides: Partial<Habit> & { id: string; name: string }): Habit {
  return {
    emoji: '✅',
    color: 'teal',
    order: 0,
    createdDate: '2026-10-01',
    archivedDate: null,
    ...overrides,
  };
}

describe('monthly analytics', () => {
  it('calculates current month live report only up to today and respects mid-month creation & archiving', () => {
    const today = '2026-12-04';
    const habits: Habit[] = [
      // Active Dec 1..4 (4 days)
      makeHabit({ id: 'h1', name: 'Water', order: 0, createdDate: '2026-11-01' }),
      // Created Dec 3 -> active Dec 3..4 (2 days)
      makeHabit({ id: 'h2', name: 'Read', order: 1, createdDate: '2026-12-03' }),
      // Archived Dec 3 -> active Dec 1..2 (2 days)
      makeHabit({
        id: 'h3',
        name: 'Stretch',
        order: 2,
        createdDate: '2026-11-01',
        archivedDate: '2026-12-03',
      }),
    ];

    const completions: Completion[] = [
      // Water: 3 of 4 (75%)
      { habitId: 'h1', date: '2026-12-01' },
      { habitId: 'h1', date: '2026-12-02' },
      { habitId: 'h1', date: '2026-12-04' },
      // Read: 2 of 2 (100%)
      { habitId: 'h2', date: '2026-12-03' },
      { habitId: 'h2', date: '2026-12-04' },
      // Stretch: 1 of 2 (50%), plus completion on archivedDate Dec 3 which must be ignored
      { habitId: 'h3', date: '2026-12-01' },
      { habitId: 'h3', date: '2026-12-03' },
    ];

    const report = buildMonthlyReport('2026-12', habits, completions, today);

    expect(report.isFinalized).toBe(false);
    expect(report.evaluationEndDate).toBe('2026-12-04');
    expect(report.totalHabitsTracked).toBe(3);
    expect(report.totalCompleted).toBe(6); // 3 + 2 + 1
    expect(report.totalIncomplete).toBe(2); // 1 + 0 + 1
    expect(report.overallRate).toBeCloseTo(6 / 8, 6);

    const water = report.habitStats.find((s) => s.habit.id === 'h1')!;
    const read = report.habitStats.find((s) => s.habit.id === 'h2')!;
    const stretch = report.habitStats.find((s) => s.habit.id === 'h3')!;

    expect(water.activeDays).toBe(4);
    expect(water.completedDays).toBe(3);
    expect(water.rate).toBeCloseTo(0.75, 6);

    expect(read.activeDays).toBe(2);
    expect(read.completedDays).toBe(2);
    expect(read.rate).toBe(1);

    expect(stretch.activeDays).toBe(2);
    expect(stretch.completedDays).toBe(1);
    expect(stretch.rate).toBeCloseTo(0.5, 6);

    // Best performing vs Needs improvement are disjoint
    expect(report.bestPerforming.map((s) => s.habit.id)).toEqual(['h2', 'h1']);
    expect(report.needsImprovement.map((s) => s.habit.id)).toEqual(['h3']);
  });

  it('finalizes past months across all days including leap-year February and compares to previous month', () => {
    const today = '2024-03-05';
    const habits: Habit[] = [
      makeHabit({ id: 'h1', name: 'Meditate', createdDate: '2024-01-01' }),
    ];

    // January (31 days): 15 completions
    const janCompletions: Completion[] = Array.from({ length: 15 }, (_, i) => ({
      habitId: 'h1',
      date: `2024-01-${String(i + 1).padStart(2, '0')}`,
    }));

    // Leap-year February 2024 (29 days): 29 completions (100%)
    const febCompletions: Completion[] = Array.from({ length: 29 }, (_, i) => ({
      habitId: 'h1',
      date: `2024-02-${String(i + 1).padStart(2, '0')}`,
    }));

    const report = buildMonthlyReport(
      '2024-02',
      habits,
      [...janCompletions, ...febCompletions],
      today
    );

    expect(report.isFinalized).toBe(true);
    expect(report.evaluationEndDate).toBe('2024-02-29');
    expect(report.dailySeries).toHaveLength(29);
    expect(report.totalCompleted).toBe(29);
    expect(report.totalIncomplete).toBe(0);
    expect(report.overallRate).toBe(1);
    expect(report.previousMonthRate).toBeCloseTo(15 / 31, 6);
    expect(report.previousMonthDelta).toBeCloseTo(1 - 15 / 31, 6);
    expect(report.needsImprovement).toEqual([]);
  });

  it('breaks ties in bestPerforming by longer streak and never overlaps best and needsImprovement', () => {
    const today = '2026-12-04';
    const habits: Habit[] = [
      makeHabit({ id: 'a', name: 'Habit A', order: 0, createdDate: '2026-12-01' }),
      makeHabit({ id: 'b', name: 'Habit B', order: 1, createdDate: '2026-12-01' }),
      makeHabit({ id: 'c', name: 'Habit C', order: 2, createdDate: '2026-12-01' }),
      makeHabit({ id: 'd', name: 'Habit D', order: 3, createdDate: '2026-12-01' }),
    ];

    const completions: Completion[] = [
      // A: 3/4 = 75%, streak 2 (days 1, 3, 4)
      { habitId: 'a', date: '2026-12-01' },
      { habitId: 'a', date: '2026-12-03' },
      { habitId: 'a', date: '2026-12-04' },
      // B: 3/4 = 75%, streak 3 (days 1, 2, 3) -> wins tie-breaker over A!
      { habitId: 'b', date: '2026-12-01' },
      { habitId: 'b', date: '2026-12-02' },
      { habitId: 'b', date: '2026-12-03' },
      // C: 1/4 = 25%
      { habitId: 'c', date: '2026-12-01' },
      // D: 2/4 = 50%
      { habitId: 'd', date: '2026-12-01' },
      { habitId: 'd', date: '2026-12-02' },
    ];

    const report = buildMonthlyReport('2026-12', habits, completions, today);
    expect(report.bestPerforming.map((s) => s.habit.id)).toEqual(['b', 'a']);
    expect(report.needsImprovement.map((s) => s.habit.id)).toEqual(['c', 'd']);
  });

  it('handles zero habits and zero-division safely', () => {
    const report = buildMonthlyReport('2026-12', [], [], '2026-12-04');
    expect(report.hasAnyData).toBe(false);
    expect(report.totalHabitsTracked).toBe(0);
    expect(report.overallRate).toBeNull();
    expect(formatPercent(report.overallRate)).toBe('—');
    expect(formatPercent(Number.NaN)).toBe('—');
  });

  it('computes available months from earliest habit/completion up to today', () => {
    const habits = [makeHabit({ id: 'h1', name: 'Water', createdDate: '2026-10-15' })];
    expect(getAvailableMonths(habits, [], '2026-12-04')).toEqual([
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
  });
});
