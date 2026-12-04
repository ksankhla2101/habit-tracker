# Habit Tracker

A calm, minimal, local-first daily habit tracker with persistent IndexedDB storage, streak tracking, daily notes, PWA installability, and monthly consistency analytics.

## Setup & Scripts

```bash
npm install
npm run dev      # Start local Vite dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check (tsc -b) and build production bundle
npm run preview  # Preview production build
```

## Architecture

### Storage Boundary (`StorageAdapter` + `IndexedDbAdapter`)
Version 1 stores all data locally in IndexedDB via **Dexie** (`habit-tracker-db`), but UI components and pure domain modules never import Dexie directly:

- `src/storage/StorageAdapter.ts`: Defines the async `StorageAdapter` interface (`listHabits`, `createHabit`, `updateHabit`, `archiveHabit`, `deleteHabitAndHistory`, `reorderHabits`, `getCompletionsInRange`, `getAllCompletions`, `setCompletion`, `getNote`, `getNotesInRange`, `getAllNotes`, `setNote`, `getSettings`, `updateSettings`, `importSeedData`, `clearAllData`).
- `src/storage/IndexedDbAdapter.ts`: Implements `StorageAdapter` using Dexie with compound key `[habitId+date]` for completions.
- `src/app/StorageProvider.tsx` & `src/app/AuthProvider.tsx`: Inject the active `StorageAdapter` and stub `currentUser` (`local-user`). All records carry an optional `userId` field.
- Cross-tab consistency is maintained via `BroadcastChannel` and `focus` / `visibilitychange` re-hydration, and `navigator.storage.persist()` is requested on first run.

#### Adding Accounts & Cloud Sync Later
To add authentication and cloud sync in v2 without rewriting screens or analytics:
1. Replace `AuthProvider` with a real auth provider supplying the signed-in `currentUser`.
2. Implement a `RemoteSyncAdapter` (or `HybridSyncAdapter`) conforming to `StorageAdapter` that reads/writes locally and syncs mutations/deltas keyed by `userId` to your backend API.
3. Pass the new adapter into `<StorageProvider adapter={...}>`.

### Local Date Model
All calendar dates are stored as local `YYYY-MM-DD` strings (`LocalDateString`) rather than UTC timestamps to prevent timezone and DST drift.

## Analytics & Streak Formulas

### Active Day Rule
A habit is active on local date `D` if and only if:
```text
habit.createdDate <= D && (habit.archivedDate === null || D < habit.archivedDate)
```
This keeps historical months accurate when habits are added mid-month or archived.

### Monthly Analytics (`src/lib/analytics/index.ts`)
- **Evaluation window**:
  - Past months (`month < currentMonth`): finalized report across all calendar days in the month.
  - Current month (`month === currentMonth`): live report from day 1 through `today`.
- **Per-habit metrics**:
  - `activeDays` = number of days in the window where the habit was active
  - `completedDays` = number of active days with a completion record
  - `incompleteDays` = `activeDays - completedDays`
  - `rate` = `completedDays / activeDays` (or `null` rendered as `"—"` when `activeDays === 0`)
- **Totals**:
  - `overallRate = sum(completedDays) / (sum(completedDays) + sum(incompleteDays))`
- **Best-performing & Needs improvement**:
  - **Best-performing**: up to 3 habits with `rate >= 70%`, ordered by highest `rate`, tie-broken by longest streak.
  - **Needs improvement**: up to 3 habits with `rate < 70%`, ordered lowest first, strictly disjoint from Best-performing.

### Streak Logic (`src/lib/streaks/index.ts`)
- **Per-habit current streak**: consecutive completed active days ending on `today`, or ending on `yesterday` if `today` is not yet completed (so a streak is not broken before the day ends).
- **Per-habit longest streak**: maximum consecutive completed active days from `createdDate` up to `min(today, dayBefore(archivedDate))`.
- **Overall perfect-day streak**: consecutive days where every active habit on that day was completed. Days with zero active habits are skipped (neither incrementing nor breaking the streak), and the same "today isn't over yet" rule applies.
