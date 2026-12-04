import { create } from 'zustand';
import { SYNC_CHANNEL_NAME, THEME_STORAGE_KEY } from '../config/constants';
import { getTodayDateString } from '../lib/dates';
import { generateSampleData } from '../lib/sampleData';
import { completionKey } from '../lib/streaks';
import { DEFAULT_SETTINGS } from '../storage/IndexedDbAdapter';
import type { StorageAdapter } from '../storage/StorageAdapter';
import type {
  AppSettings,
  Completion,
  CreateHabitInput,
  DailyNote,
  Habit,
  LocalDateString,
  UpdateHabitInput,
  YearMonthString,
} from '../types/models';

interface HabitStoreState {
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;
  habits: Habit[];
  completions: Completion[];
  notesByDate: Record<LocalDateString, DailyNote>;
  settings: AppSettings;

  hydrate: (storage: StorageAdapter) => Promise<void>;
  clearError: () => void;

  createHabit: (storage: StorageAdapter, input: CreateHabitInput) => Promise<Habit>;
  updateHabit: (
    storage: StorageAdapter,
    id: string,
    patch: UpdateHabitInput
  ) => Promise<Habit>;
  archiveHabit: (
    storage: StorageAdapter,
    id: string,
    archivedDate: LocalDateString
  ) => Promise<void>;
  deleteHabitAndHistory: (storage: StorageAdapter, id: string) => Promise<void>;
  reorderHabits: (storage: StorageAdapter, orderedActiveIds: string[]) => Promise<void>;

  toggleCompletion: (
    storage: StorageAdapter,
    habitId: string,
    date: LocalDateString
  ) => Promise<boolean>;

  saveNote: (
    storage: StorageAdapter,
    date: LocalDateString,
    text: string
  ) => Promise<void>;

  updateSettings: (
    storage: StorageAdapter,
    patch: Partial<AppSettings>
  ) => Promise<void>;
  dismissReportMonth: (storage: StorageAdapter, month: YearMonthString) => Promise<void>;
  completeOnboarding: (
    storage: StorageAdapter,
    starterHabits: CreateHabitInput[]
  ) => Promise<void>;

  loadSampleData: (storage: StorageAdapter, today?: LocalDateString) => Promise<void>;
  clearAllData: (storage: StorageAdapter) => Promise<void>;
}

function broadcastChange(): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.postMessage({ type: 'sync', timestamp: Date.now() });
    channel.close();
  } catch {
    // Ignore environments without BroadcastChannel support
  }
}

function persistThemeMirror(theme: AppSettings['theme']): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota / private mode issues
  }
}

export const useHabitStore = create<HabitStoreState>((set, get) => ({
  isLoading: true,
  isHydrated: false,
  error: null,
  habits: [],
  completions: [],
  notesByDate: {},
  settings: DEFAULT_SETTINGS,

  clearError: () => set({ error: null }),

  hydrate: async (storage) => {
    const isInitial = !get().isHydrated;
    if (isInitial) {
      set({ isLoading: true, error: null });
    }
    try {
      const [habits, completions, notes, settings] = await Promise.all([
        storage.listHabits(),
        storage.getAllCompletions(),
        storage.getAllNotes(),
        storage.getSettings(),
      ]);

      const notesByDate: Record<LocalDateString, DailyNote> = {};
      for (const note of notes) {
        notesByDate[note.date] = note;
      }

      persistThemeMirror(settings.theme);

      set({
        isLoading: false,
        isHydrated: true,
        error: null,
        habits: habits.sort((a, b) => a.order - b.order),
        completions,
        notesByDate,
        settings,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to access local storage. Check browser storage permissions.';
      set({
        isLoading: false,
        error: `Storage error: ${message}`,
      });
    }
  },

  createHabit: async (storage, input) => {
    try {
      const created = await storage.createHabit(input);
      set((state) => ({
        habits: [...state.habits, created].sort((a, b) => a.order - b.order),
        error: null,
      }));
      broadcastChange();
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create habit';
      set({ error: message });
      throw err;
    }
  },

  updateHabit: async (storage, id, patch) => {
    try {
      const updated = await storage.updateHabit(id, patch);
      set((state) => ({
        habits: state.habits.map((h) => (h.id === id ? updated : h)),
        error: null,
      }));
      broadcastChange();
      return updated;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update habit';
      set({ error: message });
      throw err;
    }
  },

  archiveHabit: async (storage, id, archivedDate) => {
    try {
      const updated = await storage.archiveHabit(id, archivedDate);
      set((state) => ({
        habits: state.habits.map((h) => (h.id === id ? updated : h)),
        error: null,
      }));
      broadcastChange();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to archive habit';
      set({ error: message });
      throw err;
    }
  },

  deleteHabitAndHistory: async (storage, id) => {
    try {
      await storage.deleteHabitAndHistory(id);
      set((state) => ({
        habits: state.habits.filter((h) => h.id !== id),
        completions: state.completions.filter((c) => c.habitId !== id),
        error: null,
      }));
      broadcastChange();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete habit';
      set({ error: message });
      throw err;
    }
  },

  reorderHabits: async (storage, orderedActiveIds) => {
    const previous = get().habits;
    const archivedHabits = previous.filter((h) => h.archivedDate !== null);
    const activeById = new Map(
      previous.filter((h) => h.archivedDate === null).map((h) => [h.id, h])
    );

    const reorderedActive: Habit[] = [];
    orderedActiveIds.forEach((id, index) => {
      const h = activeById.get(id);
      if (h) {
        reorderedActive.push({ ...h, order: index });
        activeById.delete(id);
      }
    });
    // Append any active habit not in orderedActiveIds just in case
    for (const remaining of activeById.values()) {
      reorderedActive.push({ ...remaining, order: reorderedActive.length });
    }

    const merged = [
      ...reorderedActive,
      ...archivedHabits.map((h, i) => ({ ...h, order: reorderedActive.length + i })),
    ];

    set({ habits: merged });

    try {
      await storage.reorderHabits(merged.map((h) => h.id));
      broadcastChange();
    } catch (err) {
      set({
        habits: previous,
        error: err instanceof Error ? err.message : 'Failed to save habit order',
      });
    }
  },

  toggleCompletion: async (storage, habitId, date) => {
    const prevCompletions = get().completions;
    const targetKey = completionKey(habitId, date);
    const exists = prevCompletions.some(
      (c) => completionKey(c.habitId, c.date) === targetKey
    );
    const nextCompleted = !exists;

    // Optimistic UI update
    const nextCompletions = nextCompleted
      ? [...prevCompletions, { habitId, date }]
      : prevCompletions.filter((c) => completionKey(c.habitId, c.date) !== targetKey);

    set({ completions: nextCompletions, error: null });

    try {
      await storage.setCompletion(habitId, date, nextCompleted);
      broadcastChange();
      return nextCompleted;
    } catch (err) {
      set({
        completions: prevCompletions,
        error: err instanceof Error ? err.message : 'Failed to save completion',
      });
      return exists;
    }
  },

  saveNote: async (storage, date, text) => {
    const prevNotes = get().notesByDate;
    const trimmedEmpty = text.trim().length === 0;

    // Optimistic update
    const nextNotes = { ...prevNotes };
    if (trimmedEmpty) {
      delete nextNotes[date];
    } else {
      nextNotes[date] = {
        date,
        text,
        updatedAt: Date.now(),
      };
    }
    set({ notesByDate: nextNotes });

    try {
      const saved = await storage.setNote(date, text);
      set((state) => {
        const updated = { ...state.notesByDate };
        if (saved) {
          updated[date] = saved;
        } else {
          delete updated[date];
        }
        return { notesByDate: updated, error: null };
      });
      broadcastChange();
    } catch (err) {
      set({
        notesByDate: prevNotes,
        error: err instanceof Error ? err.message : 'Failed to save daily note',
      });
    }
  },

  updateSettings: async (storage, patch) => {
    const prevSettings = get().settings;
    const optimistic: AppSettings = { ...prevSettings, ...patch };
    if (patch.theme) {
      persistThemeMirror(patch.theme);
    }
    set({ settings: optimistic });

    try {
      const saved = await storage.updateSettings(patch);
      persistThemeMirror(saved.theme);
      set({ settings: saved, error: null });
      broadcastChange();
    } catch (err) {
      persistThemeMirror(prevSettings.theme);
      set({
        settings: prevSettings,
        error: err instanceof Error ? err.message : 'Failed to save settings',
      });
    }
  },

  dismissReportMonth: async (storage, month) => {
    const current = get().settings.dismissedReportMonths;
    if (current.includes(month)) return;
    await get().updateSettings(storage, {
      dismissedReportMonths: [...current, month],
    });
  },

  completeOnboarding: async (storage, starterHabits) => {
    try {
      const created: Habit[] = [];
      for (const item of starterHabits) {
        const habit = await storage.createHabit(item);
        created.push(habit);
      }
      const nextSettings = await storage.updateSettings({ onboardingDone: true });
      set((state) => ({
        habits: [...state.habits, ...created].sort((a, b) => a.order - b.order),
        settings: nextSettings,
        error: null,
      }));
      broadcastChange();
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to complete onboarding',
      });
      throw err;
    }
  },

  loadSampleData: async (storage, today = getTodayDateString()) => {
    try {
      const sample = generateSampleData(today);
      await storage.importSeedData(sample);
      const nextSettings = await storage.updateSettings({ onboardingDone: true });
      await get().hydrate(storage);
      set({ settings: nextSettings });
      broadcastChange();
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to load sample data',
      });
      throw err;
    }
  },

  clearAllData: async (storage) => {
    try {
      await storage.clearAllData();
      persistThemeMirror('system');
      set({
        habits: [],
        completions: [],
        notesByDate: {},
        settings: { ...DEFAULT_SETTINGS },
        error: null,
      });
      broadcastChange();
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to clear data',
      });
      throw err;
    }
  },
}));
