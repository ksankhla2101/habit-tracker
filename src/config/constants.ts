import type { HabitColorId } from '../types/models';

export const APP_NAME = 'Habit Tracker';

export const LOCAL_USER_ID = 'local-user';

export const MAX_HABIT_NAME_LENGTH = 50;
export const MAX_DAILY_NOTE_LENGTH = 500;

export const THEME_STORAGE_KEY = 'habit-tracker-theme';
export const SYNC_CHANNEL_NAME = 'habit-tracker-sync';

export interface HabitColorOption {
  id: HabitColorId;
  label: string;
  light: string;
  dark: string;
}

export const HABIT_COLORS: readonly HabitColorOption[] = [
  { id: 'teal', label: 'Teal', light: '#0f766e', dark: '#2dd4bf' },
  { id: 'emerald', label: 'Emerald', light: '#059669', dark: '#34d399' },
  { id: 'sky', label: 'Sky', light: '#0284c7', dark: '#38bdf8' },
  { id: 'indigo', label: 'Indigo', light: '#4f46e5', dark: '#818cf8' },
  { id: 'violet', label: 'Violet', light: '#7c3aed', dark: '#a78bfa' },
  { id: 'rose', label: 'Rose', light: '#e11d48', dark: '#fb7185' },
  { id: 'amber', label: 'Amber', light: '#d97706', dark: '#fbbf24' },
  { id: 'coral', label: 'Coral', light: '#ea580c', dark: '#fb923c' },
  { id: 'slate', label: 'Slate', light: '#475569', dark: '#94a3b8' },
] as const;

export const HABIT_COLOR_MAP: Record<HabitColorId, HabitColorOption> = Object.fromEntries(
  HABIT_COLORS.map((c) => [c.id, c])
) as Record<HabitColorId, HabitColorOption>;

export function getHabitColorHex(color: HabitColorId, resolvedTheme: 'light' | 'dark'): string {
  const option = HABIT_COLOR_MAP[color] ?? HABIT_COLORS[0]!;
  return resolvedTheme === 'dark' ? option.dark : option.light;
}

export const HABIT_EMOJIS: readonly string[] = [
  '💧',
  '📖',
  '🏃',
  '🧘',
  '😴',
  '🥗',
  '✍️',
  '🎸',
  '🧹',
  '💊',
  '☀️',
  '🚶',
  '🧠',
  '💪',
  '📵',
  '🍵',
  '🎯',
  '🌿',
] as const;

export interface StarterHabitTemplate {
  name: string;
  emoji: string;
  color: HabitColorId;
}

export const STARTER_HABITS: readonly StarterHabitTemplate[] = [
  { name: 'Drink water', emoji: '💧', color: 'sky' },
  { name: 'Read 20 minutes', emoji: '📖', color: 'indigo' },
  { name: 'Exercise', emoji: '🏃', color: 'emerald' },
  { name: 'Meditate', emoji: '🧘', color: 'violet' },
  { name: 'Sleep early', emoji: '😴', color: 'teal' },
] as const;
