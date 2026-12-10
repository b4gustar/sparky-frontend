import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";
import { addDays, dayKey } from "@/lib/date";

export interface LessonRecord {
  completedAt: string;
  accuracy: number;
  xp: number;
}

export interface DailyRecord {
  date: string;
  xp: number;
  lessons: number;
  mentor: boolean;
  cards: boolean;
}

/** One day of activity — the source of the parent's weekly report. */
export interface DayStat {
  xp: number;
  lessons: number;
  minutes: number;
  tests: number;
}

export interface TestRecord {
  bestScore: number;
  passed: boolean;
  passedAt: string | null;
  attempts: number;
}

export interface SessionResult {
  /** Set when a whole lesson was completed. */
  lessonId?: string;
  /** Set when a unit test was taken. */
  test?: { unitId: string; score: number; passed: boolean };
  xp: number;
  answered: number;
  correct: number;
  durationMs?: number;
  /** Step keys the student got wrong during the session. */
  mistakes: string[];
  /** Step keys the student answered right on the first try (removed from mistakes). */
  fixed: string[];
}

export const DAILY_GOALS = [
  { xp: 10, label: "Лёгкая" },
  { xp: 20, label: "Обычная" },
  { xp: 30, label: "Серьёзная" },
  { xp: 50, label: "Супер" },
] as const;

/** How many days of history the report keeps. */
const HISTORY_DAYS = 60;

interface ProgressState {
  totalXp: number;
  dailyGoal: number;
  daily: DailyRecord;
  days: Record<string, DayStat>;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  /** Bought in the shop: each one saves the streak after one missed day. */
  streakFreezes: number;
  completedLessons: Record<string, LessonRecord>;
  tests: Record<string, TestRecord>;
  mistakes: string[];
  answered: number;
  correct: number;
  /** When «Сбросить прогресс» was last used (the account sync lets a newer reset win). */
  resetAt: string | null;

  finishSession: (result: SessionResult) => void;
  finishCards: (xp: number) => void;
  markMentorUsed: () => void;
  setDailyGoal: (xp: number) => void;
  addStreakFreeze: () => void;
  resetProgress: () => void;
}

const emptyDay = (date: string): DailyRecord => ({
  date,
  xp: 0,
  lessons: 0,
  mentor: false,
  cards: false,
});

const emptyStat = (): DayStat => ({ xp: 0, lessons: 0, minutes: 0, tests: 0 });

const initialProgress = () => ({
  totalXp: 0,
  dailyGoal: 20,
  daily: emptyDay(dayKey()),
  days: {} as Record<string, DayStat>,
  streak: 0,
  bestStreak: 0,
  lastActiveDate: null as string | null,
  streakFreezes: 0,
  completedLessons: {} as Record<string, LessonRecord>,
  tests: {} as Record<string, TestRecord>,
  mistakes: [] as string[],
  answered: 0,
  correct: 0,
  resetAt: null as string | null,
});

function currentDay(state: ProgressState): DailyRecord {
  const today = dayKey();
  return state.daily.date === today ? state.daily : emptyDay(today);
}

/** Minutes of a session for the report; short sessions still count as one minute. */
function toMinutes(durationMs: number | undefined): number {
  if (!durationMs || durationMs < 15_000) return 0;
  return Math.max(1, Math.round(durationMs / 60_000));
}

/** Applies earned XP for today, extends the day streak and logs the day for the report. */
function withActivity(state: ProgressState, xp: number, patch: Partial<DailyRecord> = {}, stat: Partial<DayStat> = {}) {
  const today = dayKey();
  const day = currentDay(state);
  let { streak, bestStreak, lastActiveDate, streakFreezes } = state;

  if (lastActiveDate !== today) {
    if (lastActiveDate === addDays(today, -1)) {
      streak += 1;
    } else if (lastActiveDate === addDays(today, -2) && streakFreezes > 0) {
      // One missed day is covered by a streak freeze from the shop.
      streak += 1;
      streakFreezes -= 1;
    } else {
      streak = 1;
    }
    bestStreak = Math.max(bestStreak, streak);
    lastActiveDate = today;
  }

  const oldest = addDays(today, -HISTORY_DAYS);
  const prev = state.days[today] ?? emptyStat();
  const days: Record<string, DayStat> = {};
  for (const [key, value] of Object.entries(state.days)) {
    if (key >= oldest) days[key] = value;
  }
  days[today] = {
    xp: prev.xp + xp,
    lessons: prev.lessons + (stat.lessons ?? 0),
    minutes: prev.minutes + (stat.minutes ?? 0),
    tests: prev.tests + (stat.tests ?? 0),
  };

  return {
    totalXp: state.totalXp + xp,
    daily: { ...day, ...patch, xp: day.xp + xp },
    days,
    streak,
    bestStreak,
    lastActiveDate,
    streakFreezes,
  };
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      ...initialProgress(),

      finishSession: (result) =>
        set((state) => {
          const day = currentDay(state);
          const completedLessons = { ...state.completedLessons };
          if (result.lessonId) {
            const accuracy = result.answered > 0 ? result.correct / result.answered : 1;
            completedLessons[result.lessonId] = {
              completedAt: new Date().toISOString(),
              accuracy,
              xp: result.xp,
            };
          }

          const tests = { ...state.tests };
          if (result.test) {
            const prev = tests[result.test.unitId];
            tests[result.test.unitId] = {
              bestScore: Math.max(prev?.bestScore ?? 0, result.test.score),
              passed: Boolean(prev?.passed) || result.test.passed,
              passedAt: prev?.passedAt ?? (result.test.passed ? new Date().toISOString() : null),
              attempts: (prev?.attempts ?? 0) + 1,
            };
          }

          const fixed = new Set(result.fixed);
          const mistakes = [
            ...state.mistakes.filter((key) => !fixed.has(key)),
            ...result.mistakes.filter((key) => !state.mistakes.includes(key)),
          ];

          return {
            ...withActivity(
              state,
              result.xp,
              { lessons: day.lessons + (result.lessonId ? 1 : 0) },
              {
                lessons: result.lessonId ? 1 : 0,
                tests: result.test ? 1 : 0,
                minutes: toMinutes(result.durationMs),
              },
            ),
            completedLessons,
            tests,
            mistakes: Array.from(new Set(mistakes)),
            answered: state.answered + result.answered,
            correct: state.correct + result.correct,
          };
        }),

      finishCards: (xp) => set((state) => withActivity(state, xp, { cards: true }, { minutes: 1 })),

      markMentorUsed: () =>
        set((state) => ({ daily: { ...currentDay(state), mentor: true } })),

      setDailyGoal: (xp) => set({ dailyGoal: xp }),

      addStreakFreeze: () => set((state) => ({ streakFreezes: state.streakFreezes + 1 })),

      // Freezes are bought with Спарки, so they survive a progress reset.
      resetProgress: () =>
        set((state) => ({ ...initialProgress(), streakFreezes: state.streakFreezes, resetAt: new Date().toISOString() })),
    }),
    {
      name: persistKey("progress"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);

/** Today's record — safe to call with a stale `daily` from a previous day. */
export function todayRecord(daily: DailyRecord): DailyRecord {
  const today = dayKey();
  return daily.date === today ? daily : emptyDay(today);
}

/** The streak shown in the UI: it resets if the student skipped a day (and has no freeze for it). */
export function visibleStreak(streak: number, lastActiveDate: string | null, freezes = 0): number {
  const today = dayKey();
  if (lastActiveDate === today || lastActiveDate === addDays(today, -1)) return streak;
  if (freezes > 0 && lastActiveDate === addDays(today, -2)) return streak;
  return 0;
}

/** The last 7 days (oldest first) for charts and the weekly report. */
export function lastWeek(days: Record<string, DayStat>): { date: string; stat: DayStat }[] {
  const today = dayKey();
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, stat: days[date] ?? emptyStat() };
  });
}
