import Dexie, { type Table } from 'dexie';
import { LOCAL_USER_ID } from '../config/constants';
import { getTodayDateString } from '../lib/dates';
import type {
  AppSettings,
  Completion,
  CreateHabitInput,
  DailyNote,
  Habit,
  LocalDateString,
  UpdateHabitInput,
} from '../types/models';
import type { SeedDataPayload, StorageAdapter } from './StorageAdapter';

interface StoredSettings extends AppSettings {
  key: string;
}

const SETTINGS_KEY = 'app-settings';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  reminderEnabled: false,
  reminderTime: '20:00',
  onboardingDone: false,
  dismissedReportMonths: [],
  lastReminderNotifiedDate: null,
  userId: LOCAL_USER_ID,
};

class HabitTrackerDatabase extends Dexie {
  habits!: Table<Habit, string>;
  completions!: Table<Completion, [string, string]>;
  notes!: Table<DailyNote, string>;
  settings!: Table<StoredSettings, string>;

  constructor() {
    super('habit-tracker-db');
    this.version(1).stores({
      habits: 'id, order, createdDate, archivedDate',
      completions: '[habitId+date], habitId, date',
      notes: 'date',
      settings: 'key',
    });
  }
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `habit-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export class IndexedDbAdapter implements StorageAdapter {
  private readonly db: HabitTrackerDatabase;
  private readonly userId: string;

  constructor(userId: string = LOCAL_USER_ID) {
    this.db = new HabitTrackerDatabase();
    this.userId = userId;
  }

  async listHabits(): Promise<Habit[]> {
    const all = await this.db.habits.toArray();
    return all.sort((a, b) => a.order - b.order);
  }

  async createHabit(input: CreateHabitInput): Promise<Habit> {
    const existing = await this.db.habits.toArray();
    const maxOrder = existing.reduce((max, h) => Math.max(max, h.order), -1);

    const habit: Habit = {
      id: generateId(),
      name: input.name.trim(),
      emoji: input.emoji,
      color: input.color,
      order: maxOrder + 1,
      createdDate: input.createdDate ?? getTodayDateString(),
      archivedDate: null,
      userId: this.userId,
    };

    await this.db.habits.put(habit);
    return habit;
  }

  async updateHabit(id: string, patch: UpdateHabitInput): Promise<Habit> {
    const existing = await this.db.habits.get(id);
    if (!existing) {
      throw new Error(`Habit "${id}" not found`);
    }

    const updated: Habit = {
      ...existing,
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.emoji !== undefined ? { emoji: patch.emoji } : {}),
      ...(patch.color !== undefined ? { color: patch.color } : {}),
    };

    await this.db.habits.put(updated);
    return updated;
  }

  async archiveHabit(id: string, archivedDate: LocalDateString): Promise<Habit> {
    const existing = await this.db.habits.get(id);
    if (!existing) {
      throw new Error(`Habit "${id}" not found`);
    }

    const updated: Habit = {
      ...existing,
      archivedDate,
    };

    await this.db.habits.put(updated);
    return updated;
  }

  async deleteHabitAndHistory(id: string): Promise<void> {
    await this.db.transaction('rw', this.db.habits, this.db.completions, async () => {
      await this.db.completions.where('habitId').equals(id).delete();
      await this.db.habits.delete(id);
    });
  }

  async reorderHabits(orderedIds: string[]): Promise<void> {
    await this.db.transaction('rw', this.db.habits, async () => {
      const updates = orderedIds.map((id, idx) =>
        this.db.habits.update(id, { order: idx })
      );
      await Promise.all(updates);
    });
  }

  async getCompletionsInRange(
    startDate: LocalDateString,
    endDate: LocalDateString
  ): Promise<Completion[]> {
    return this.db.completions.where('date').between(startDate, endDate, true, true).toArray();
  }

  async getAllCompletions(): Promise<Completion[]> {
    return this.db.completions.toArray();
  }

  async setCompletion(
    habitId: string,
    date: LocalDateString,
    completed: boolean
  ): Promise<void> {
    if (completed) {
      await this.db.completions.put({
        habitId,
        date,
        userId: this.userId,
      });
    } else {
      await this.db.completions.delete([habitId, date]);
    }
  }

  async getNote(date: LocalDateString): Promise<DailyNote | null> {
    const note = await this.db.notes.get(date);
    return note ?? null;
  }

  async getNotesInRange(
    startDate: LocalDateString,
    endDate: LocalDateString
  ): Promise<DailyNote[]> {
    return this.db.notes.where('date').between(startDate, endDate, true, true).toArray();
  }

  async getAllNotes(): Promise<DailyNote[]> {
    return this.db.notes.toArray();
  }

  async setNote(date: LocalDateString, text: string): Promise<DailyNote | null> {
    if (text.trim().length === 0) {
      await this.db.notes.delete(date);
      return null;
    }

    const note: DailyNote = {
      date,
      text,
      updatedAt: Date.now(),
      userId: this.userId,
    };
    await this.db.notes.put(note);
    return note;
  }

  async getSettings(): Promise<AppSettings> {
    const stored = await this.db.settings.get(SETTINGS_KEY);
    if (!stored) {
      return { ...DEFAULT_SETTINGS, userId: this.userId };
    }
    const { key: _ignored, ...rest } = stored;
    return {
      ...DEFAULT_SETTINGS,
      ...rest,
      dismissedReportMonths: rest.dismissedReportMonths ?? [],
    };
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    const current = await this.getSettings();
    const next: AppSettings = {
      ...current,
      ...patch,
      userId: this.userId,
    };
    await this.db.settings.put({
      ...next,
      key: SETTINGS_KEY,
    });
    return next;
  }

  async importSeedData(payload: SeedDataPayload): Promise<void> {
    await this.db.transaction(
      'rw',
      this.db.habits,
      this.db.completions,
      this.db.notes,
      this.db.settings,
      async () => {
        const existingHabits = await this.db.habits.toArray();
        const existingIds = new Set(existingHabits.map((h) => h.id));
        const nonSampleHabits = existingHabits.filter((h) => !existingIds.has(`sample-${h.id}`) && !h.id.startsWith('sample-'));
        const offset = nonSampleHabits.length;

        const shiftedSampleHabits = payload.habits.map((h, idx) => ({
          ...h,
          order: existingIds.has(h.id) ? h.order : offset + idx,
          userId: this.userId,
        }));

        await this.db.habits.bulkPut(shiftedSampleHabits);
        await this.db.completions.bulkPut(
          payload.completions.map((c) => ({ ...c, userId: this.userId }))
        );
        await this.db.notes.bulkPut(
          payload.notes.map((n) => ({ ...n, userId: this.userId }))
        );
      }
    );
  }

  async clearAllData(): Promise<void> {
    await this.db.transaction(
      'rw',
      this.db.habits,
      this.db.completions,
      this.db.notes,
      this.db.settings,
      async () => {
        await this.db.habits.clear();
        await this.db.completions.clear();
        await this.db.notes.clear();
        await this.db.settings.clear();
      }
    );
  }
}
