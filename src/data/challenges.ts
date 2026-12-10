import { addDays, dayKey } from "@/lib/date";
import type { DayStat } from "@/store/progressStore";

// Weekly challenges (Spark_TZ 8.3): up to 3 at a time, Monday to Sunday. The set rotates by
// week, progress comes from the day log of the progress store, the reward is paid once per week.

export type ChallengeMetric = "lessons" | "activeDays" | "xp" | "tests" | "minutes";

export interface Challenge {
  id: string;
  emoji: string;
  title: string;
  metric: ChallengeMetric;
  target: number;
}

const POOL: Challenge[] = [
  { id: "lessons-5", emoji: "📚", title: "Пройди 5 уроков", metric: "lessons", target: 5 },
  { id: "days-5", emoji: "🔥", title: "Учись 5 дней на этой неделе", metric: "activeDays", target: 5 },
  { id: "xp-150", emoji: "⚡", title: "Набери 150 XP", metric: "xp", target: 150 },
  { id: "test-1", emoji: "🎯", title: "Сдай тест по теме", metric: "tests", target: 1 },
  { id: "minutes-60", emoji: "⏱️", title: "Позанимайся 60 минут", metric: "minutes", target: 60 },
  { id: "lessons-3", emoji: "🚀", title: "Пройди 3 урока", metric: "lessons", target: 3 },
];

/** Monday of the current week, "YYYY-MM-DD". */
export function weekStart(today: string = dayKey()): string {
  const [y, m, d] = today.split("-").map(Number);
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7; // Monday = 0
  return addDays(today, -weekday);
}

/** Whole days left until Sunday ends, counting today. */
export function daysLeft(today: string = dayKey()): number {
  const [y, m, d] = today.split("-").map(Number);
  return 7 - ((new Date(y, m - 1, d).getDay() + 6) % 7);
}

/** Three challenges for the week: a different trio every week. */
export function weeklyChallenges(start: string = weekStart()): Challenge[] {
  const [y, m, d] = start.split("-").map(Number);
  const week = Math.floor(Date.UTC(y, m - 1, d) / (7 * 24 * 3600 * 1000));
  return [0, 1, 2].map((i) => POOL[(week * 3 + i) % POOL.length]);
}

export interface ChallengeProgress {
  challenge: Challenge;
  current: number;
  done: boolean;
  /** Wallet key: the reward is paid once per challenge per week. */
  rewardKey: string;
}

export function challengeProgress(days: Record<string, DayStat>, today: string = dayKey()): ChallengeProgress[] {
  const start = weekStart(today);
  const week: DayStat[] = [];
  for (let date = start; date <= today; date = addDays(date, 1)) {
    if (days[date]) week.push(days[date]);
  }
  const totals: Record<ChallengeMetric, number> = {
    lessons: week.reduce((sum, d) => sum + d.lessons, 0),
    activeDays: week.filter((d) => d.xp > 0).length,
    xp: week.reduce((sum, d) => sum + d.xp, 0),
    tests: week.reduce((sum, d) => sum + d.tests, 0),
    minutes: week.reduce((sum, d) => sum + d.minutes, 0),
  };
  return weeklyChallenges(start).map((challenge) => {
    const current = Math.min(totals[challenge.metric], challenge.target);
    return { challenge, current, done: current >= challenge.target, rewardKey: `challenge:${start}:${challenge.id}` };
  });
}
