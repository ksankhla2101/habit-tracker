import { describe, expect, it } from 'vitest';
import {
  addDaysToLocalDate,
  enumerateDates,
  getMonthBounds,
  getNextYearMonth,
  getPreviousYearMonth,
  getYearMonth,
  isFutureLocalDate,
  isValidLocalDateString,
} from './index';

describe('dates utilities', () => {
  it('validates local YYYY-MM-DD strings including leap years', () => {
    expect(isValidLocalDateString('2024-02-29')).toBe(true); // 2024 is leap year
    expect(isValidLocalDateString('2025-02-29')).toBe(false); // 2025 is non-leap
    expect(isValidLocalDateString('2026-04-31')).toBe(false);
    expect(isValidLocalDateString('2026-12-04')).toBe(true);
    expect(isValidLocalDateString('2026-13-01')).toBe(false);
  });

  it('handles month boundaries and leap-year February in getMonthBounds', () => {
    expect(getMonthBounds('2024-02')).toEqual({
      start: '2024-02-01',
      end: '2024-02-29',
      daysInMonth: 29,
    });
    expect(getMonthBounds('2025-02')).toEqual({
      start: '2025-02-01',
      end: '2025-02-28',
      daysInMonth: 28,
    });
    expect(getMonthBounds('2026-04')).toEqual({
      start: '2026-04-01',
      end: '2026-04-30',
      daysInMonth: 30,
    });
    expect(getMonthBounds('2026-12')).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
      daysInMonth: 31,
    });
  });

  it('adds and subtracts days across month and year boundaries without DST drift', () => {
    expect(addDaysToLocalDate('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysToLocalDate('2024-02-29', 1)).toBe('2024-03-01');
    expect(addDaysToLocalDate('2026-01-01', -1)).toBe('2025-12-31');
    // US DST spring-forward & fall-back dates
    expect(addDaysToLocalDate('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDaysToLocalDate('2026-11-01', 1)).toBe('2026-11-02');
  });

  it('navigates year-months across December/January boundary', () => {
    expect(getPreviousYearMonth('2026-01')).toBe('2025-12');
    expect(getNextYearMonth('2025-12')).toBe('2026-01');
    expect(getYearMonth('2026-12-04')).toBe('2026-12');
  });

  it('enumerates inclusive date intervals and returns empty when start > end', () => {
    expect(enumerateDates('2026-02-27', '2026-03-02')).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
    expect(enumerateDates('2026-03-05', '2026-03-01')).toEqual([]);
  });

  it('detects future local dates accurately', () => {
    expect(isFutureLocalDate('2026-12-05', '2026-12-04')).toBe(true);
    expect(isFutureLocalDate('2026-12-04', '2026-12-04')).toBe(false);
    expect(isFutureLocalDate('2026-12-03', '2026-12-04')).toBe(false);
  });
});
