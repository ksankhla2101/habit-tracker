import { describe, expect, it } from 'vitest';
import type { Completion, Habit } from '../../types/models';
import {
  buildCompletionSet,
  calculateHabitStreaks,
  calculatePerfectDayStreak,
  isHabitActiveOnDate,
} from './index';

function makeHabit(overrides: Partial<Habit> & { id: string }): Habit {
  return {
    name: 'Test Habit',
    emoji: '💧',
    color: 'teal',
    order: 0,
    createdDate: '2026-11-01',
    archivedDate: null,
    ...overrides,
  };
}

describe('active day rule & streak logic', () => {
  it('enforces createdDate <= D and (archivedDate is null or D < archivedDate)', () => {
    const activeHabit = makeHabit({
      id: 'h1',
      createdDate: '2026-11-10',
      archivedDate: '2026-11-20',
    });

    expect(isHabitActiveOnDate(activeHabit, '2026-11-09')).toBe(false);
    expect(isHabitActiveOnDate(activeHabit, '2026-11-10')).toBe(true);
    expect(isHabitActiveOnDate(activeHabit, '2026-11-19')).toBe(true);
    expect(isHabitActiveOnDate(activeHabit, '2026-11-20')).toBe(false);
    expect(isHabitActiveOnDate(activeHabit, '2026-11-25')).toBe(false);
  });

  it('keeps per-habit streak alive if today is not yet completed, counting back from yesterday', () => {
    const habit = makeHabit({ id: 'h1', createdDate: '2026-11-25' });
    const completed = new Set(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03']);

    // Today is 2026-12-04 and is not checked yet
    expect(calculateHabitStreaks(habit, completed, '2026-12-04')).toEqual({
      currentStreak: 4,
      longestStreak: 4,
    });

    // Once today IS checked, currentStreak becomes 5
    completed.add('2026-12-04');
    expect(calculateHabitStreaks(habit, completed, '2026-12-04')).toEqual({
      currentStreak: 5,
      longestStreak: 5,
    });
  });

  it('breaks per-habit streak when yesterday and today are both missed', () => {
    const habit = makeHabit({ id: 'h1', createdDate: '2026-11-25' });
    const completed = new Set(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);

    expect(calculateHabitStreaks(habit, completed, '2026-12-04')).toEqual({
      currentStreak: 0,
      longestStreak: 5,
    });
  });

  it('stops counting archived habit streaks after archivedDate and returns currentStreak 0', () => {
    const habit = makeHabit({
      id: 'h1',
      createdDate: '2026-11-01',
      archivedDate: '2026-11-06',
    });
    const completed = new Set([
      '2026-11-01',
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-05',
      // stray completion on archivedDate should not count
      '2026-11-06',
    ]);

    expect(calculateHabitStreaks(habit, completed, '2026-12-04')).toEqual({
      currentStreak: 0,
      longestStreak: 5,
    });
  });

  it('computes overall perfect-day streak, skipping zero-habit gaps and respecting today-not-finished', () => {
    const h1 = makeHabit({ id: 'h1', createdDate: '2026-11-28', archivedDate: '2026-11-30' });
    // Gap on 2026-11-30 (0 active habits!)
    const h2 = makeHabit({ id: 'h2', createdDate: '2026-12-01', archivedDate: null });
    const h3 = makeHabit({ id: 'h3', createdDate: '2026-12-03', archivedDate: null });

    const completions: Completion[] = [
      { habitId: 'h1', date: '2026-11-28' },
      { habitId: 'h1', date: '2026-11-29' },
      // 2026-11-30 has 0 active habits -> skipped
      { habitId: 'h2', date: '2026-12-01' },
      { habitId: 'h2', date: '2026-12-02' },
      // On 2026-12-03 both h2 and h3 are active and completed
      { habitId: 'h2', date: '2026-12-03' },
      { habitId: 'h3', date: '2026-12-03' },
      // On 2026-12-04 (today), only h2 is done so far (h3 pending)
      { habitId: 'h2', date: '2026-12-04' },
    ];

    const set = buildCompletionSet(completions);
    expect(calculatePerfectDayStreak([h1, h2, h3], set, '2026-12-04')).toEqual({
      currentStreak: 5,
      longestStreak: 5,
    });

    // Complete h3 today -> streak becomes 6
    set.add('h3::2026-12-04');
    expect(calculatePerfectDayStreak([h1, h2, h3], set, '2026-12-04')).toEqual({
      currentStreak: 6,
      longestStreak: 6,
    });
  });

  it('returns 0 perfect-day streak when no habits exist', () => {
    expect(calculatePerfectDayStreak([], new Set(), '2026-12-04')).toEqual({
      currentStreak: 0,
      longestStreak: 0,
    });
  });
});
