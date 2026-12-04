/**
 * Local calendar date in YYYY-MM-DD format (never UTC timestamps).
 */
export type LocalDateString = string;

/**
 * Local year-month key in YYYY-MM format.
 */
export type YearMonthString = string;

export type ThemeMode = 'system' | 'light' | 'dark';

export type HabitColorId =
  | 'teal'
  | 'emerald'
  | 'sky'
  | 'indigo'
  | 'violet'
  | 'rose'
  | 'amber'
  | 'coral'
  | 'slate';

export interface UserIdentity {
  id: string;
  displayName: string;
  isLocalOnly: boolean;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: HabitColorId;
  order: number;
  createdDate: LocalDateString;
  archivedDate: LocalDateString | null;
  userId?: string;
}

export interface CreateHabitInput {
  name: string;
  emoji: string;
  color: HabitColorId;
  createdDate?: LocalDateString;
}

export interface UpdateHabitInput {
  name?: string;
  emoji?: string;
  color?: HabitColorId;
}

export interface Completion {
  habitId: string;
  date: LocalDateString;
  userId?: string;
}

export interface DailyNote {
  date: LocalDateString;
  text: string;
  updatedAt: number;
  userId?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm
  onboardingDone: boolean;
  dismissedReportMonths: YearMonthString[];
  lastReminderNotifiedDate?: LocalDateString | null;
  userId?: string;
}

export interface HabitMonthStats {
  habit: Habit;
  activeDays: number;
  completedDays: number;
  incompleteDays: number;
  rate: number | null; // 0..1 or null if activeDays === 0
  currentStreak: number;
  longestStreak: number;
}

export interface DailyProgressPoint {
  date: LocalDateString;
  dayOfMonth: number;
  label: string;
  activeCount: number;
  completedCount: number;
  rate: number | null; // 0..100 or null if activeCount === 0
}

export interface MonthlyAnalyticsReport {
  month: YearMonthString;
  isFinalized: boolean;
  evaluationEndDate: LocalDateString;
  hasAnyData: boolean;
  totalHabitsTracked: number;
  totalCompleted: number;
  totalIncomplete: number;
  overallRate: number | null; // 0..1 or null
  previousMonthRate: number | null;
  previousMonthDelta: number | null; // percentage points or rate diff (-1..1)
  habitStats: HabitMonthStats[];
  bestPerforming: HabitMonthStats[];
  needsImprovement: HabitMonthStats[];
  dailySeries: DailyProgressPoint[];
}
