import type {
  AppSettings,
  Completion,
  CreateHabitInput,
  DailyNote,
  Habit,
  LocalDateString,
  UpdateHabitInput,
} from '../types/models';

export interface SeedDataPayload {
  habits: Habit[];
  completions: Completion[];
  notes: DailyNote[];
}

export interface StorageAdapter {
  listHabits(): Promise<Habit[]>;
  createHabit(input: CreateHabitInput): Promise<Habit>;
  updateHabit(id: string, patch: UpdateHabitInput): Promise<Habit>;
  archiveHabit(id: string, archivedDate: LocalDateString): Promise<Habit>;
  deleteHabitAndHistory(id: string): Promise<void>;
  reorderHabits(orderedIds: string[]): Promise<void>;

  getCompletionsInRange(
    startDate: LocalDateString,
    endDate: LocalDateString
  ): Promise<Completion[]>;
  getAllCompletions(): Promise<Completion[]>;
  setCompletion(habitId: string, date: LocalDateString, completed: boolean): Promise<void>;

  getNote(date: LocalDateString): Promise<DailyNote | null>;
  getNotesInRange(
    startDate: LocalDateString,
    endDate: LocalDateString
  ): Promise<DailyNote[]>;
  getAllNotes(): Promise<DailyNote[]>;
  setNote(date: LocalDateString, text: string): Promise<DailyNote | null>;

  getSettings(): Promise<AppSettings>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;

  importSeedData(payload: SeedDataPayload): Promise<void>;
  clearAllData(): Promise<void>;
}
