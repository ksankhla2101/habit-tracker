import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDaysInMonth,
  isValid,
  parse,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import type { LocalDateString, YearMonthString } from '../../types/models';

const DATE_FORMAT = 'yyyy-MM-dd';
const YEAR_MONTH_FORMAT = 'yyyy-MM';

export function toLocalDateString(date: Date): LocalDateString {
  return format(date, DATE_FORMAT);
}

export function getTodayDateString(now: Date = new Date()): LocalDateString {
  return toLocalDateString(now);
}

export function getCurrentTimeHHmm(now: Date = new Date()): string {
  return format(now, 'HH:mm');
}

export function parseLocalDate(dateStr: LocalDateString): Date {
  const parsed = parse(dateStr, DATE_FORMAT, new Date());
  if (!isValid(parsed)) {
    throw new Error(`Invalid local date string: "${dateStr}"`);
  }
  return parsed;
}

export function isValidLocalDateString(value: string): value is LocalDateString {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parse(value, DATE_FORMAT, new Date());
  return isValid(parsed) && format(parsed, DATE_FORMAT) === value;
}

export function addDaysToLocalDate(dateStr: LocalDateString, deltaDays: number): LocalDateString {
  return toLocalDateString(addDays(parseLocalDate(dateStr), deltaDays));
}

export function getYearMonth(dateStr: LocalDateString): YearMonthString {
  return dateStr.slice(0, 7);
}

export function parseYearMonth(ym: YearMonthString): Date {
  const parsed = parse(`${ym}-01`, DATE_FORMAT, new Date());
  if (!isValid(parsed)) {
    throw new Error(`Invalid year-month string: "${ym}"`);
  }
  return parsed;
}

export function getPreviousYearMonth(ym: YearMonthString): YearMonthString {
  return format(subMonths(parseYearMonth(ym), 1), YEAR_MONTH_FORMAT);
}

export function getNextYearMonth(ym: YearMonthString): YearMonthString {
  return format(addMonths(parseYearMonth(ym), 1), YEAR_MONTH_FORMAT);
}

export function getMonthBounds(ym: YearMonthString): {
  start: LocalDateString;
  end: LocalDateString;
  daysInMonth: number;
} {
  const anchor = parseYearMonth(ym);
  return {
    start: toLocalDateString(startOfMonth(anchor)),
    end: toLocalDateString(endOfMonth(anchor)),
    daysInMonth: getDaysInMonth(anchor),
  };
}

export function enumerateDates(start: LocalDateString, end: LocalDateString): LocalDateString[] {
  if (start > end) return [];
  return eachDayOfInterval({
    start: parseLocalDate(start),
    end: parseLocalDate(end),
  }).map(toLocalDateString);
}

export function getCalendarGridDays(ym: YearMonthString): LocalDateString[] {
  const anchor = parseYearMonth(ym);
  const gridStart = startOfWeek(startOfMonth(anchor), { weekStartsOn: 0 });
  const gridEnd = endOfWeek(endOfMonth(anchor), { weekStartsOn: 0 });
  return eachDayOfInterval({ start: gridStart, end: gridEnd }).map(toLocalDateString);
}

export function formatFullWeekdayDate(dateStr: LocalDateString): string {
  return format(parseLocalDate(dateStr), 'EEEE, d MMMM');
}

export function formatShortDate(dateStr: LocalDateString): string {
  return format(parseLocalDate(dateStr), 'MMM d, yyyy');
}

export function formatMonthTitle(ym: YearMonthString): string {
  return format(parseYearMonth(ym), 'MMMM yyyy');
}

export function formatMonthShortName(ym: YearMonthString): string {
  return format(parseYearMonth(ym), 'MMMM');
}

export function isFutureLocalDate(dateStr: LocalDateString, today: LocalDateString): boolean {
  return dateStr > today;
}

export function getGreetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
