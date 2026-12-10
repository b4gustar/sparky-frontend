import { getPlan, isPaidPlan } from "@/data/plans";
import { PlanId } from "@/types/learning";

import { trPlural } from "@/i18n/ui";

// Спарки — the in-app currency: 1 Спарк = 1 ₸. Students earn them for lessons, tests and
// projects, spend them in the shop or withdraw them as money with a parent's approval.

export type RewardKind = "lesson" | "perfectLesson" | "test" | "practicum" | "bigProject" | "challenge" | "dailyGoal";

// The economy (paid plans — everyone while subscriptions are off). A month of study by the plan,
// about 20 lessons, the unit tests and a project, 5 days a week, pays about the monthly cap
// (PAID_SPARK_CAP, 4 000): lessons 20 × 60–80 ≈ 1 400, the daily goal 22 × 40 ≈ 900, 4 tests × 200
// = 800, weekly challenges ~10 × 100 = 1 000, a practicum 300. Lessons and the daily goal pay at
// most DAILY_SPARK_CAP a day, so one long evening can't replace a month of steady study; tests,
// challenges and projects are limited by themselves (once per unit, 3 a week, once per project).

/** Rewards on any paid plan. `perfectLesson` is added to `lesson` when there was no mistake. */
export const SPARK_REWARDS: Record<RewardKind, number> = {
  lesson: 60,
  perfectLesson: 20,
  test: 200,
  practicum: 300,
  bigProject: 600,
  challenge: 100,
  dailyGoal: 40,
};

/** Most Спарков a day from lessons and the daily goal. */
export const DAILY_SPARK_CAP = 250;

/** Reward keys that count toward DAILY_SPARK_CAP: lessons and the daily goal. */
export const isDailyCapped = (key: string) => key.startsWith("lesson:") || key.startsWith("goal:");

/** On the free plan Sparks come 14 times slower (and the plan caps them at 500 instead of 4 000 a month). */
export const FREE_PLAN_SLOWDOWN = 14;

export { MIN_WITHDRAWAL } from "@/data/plans";

/** Bonus for a friend's referral code and for inviting a friend who buys a plan. */
export const REFERRAL_WELCOME_BONUS = 500;
export const REFERRAL_INVITE_BONUS = 1000;

export function rewardFor(kind: RewardKind, plan: PlanId): number {
  const base = SPARK_REWARDS[kind];
  return isPaidPlan(plan) ? base : Math.round(base / FREE_PLAN_SLOWDOWN);
}

export function monthlyCap(plan: PlanId): number {
  return getPlan(plan).sparkCap;
}

/** "YYYY-MM" of the local calendar month. */
export function monthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** 6450 → "6 450" (non-breaking space, the Russian way). */
export function formatNumber(value: number): string {
  const sign = value < 0 ? "−" : "";
  return sign + String(Math.abs(Math.round(value))).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
}

export function formatTenge(value: number): string {
  return `${formatNumber(value)}\u00A0₸`;
}

export function sparksWord(value: number): string {
  return trPlural(Math.abs(value), ["Спарк", "Спарка", "Спарков"]);
}

/** 350 → "350 Спарков". */
export function formatSparks(value: number): string {
  return `${formatNumber(value)}\u00A0${sparksWord(value)}`;
}

/** A stable invite code for a user id, e.g. "SPARKY-4F7KQ". */
export function referralCode(userId: string): string {
  let hash = 7;
  for (let i = 0; i < userId.length; i++) hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  return `SPARKY-${hash.toString(36).toUpperCase().slice(-5).padStart(5, "0")}`;
}

export function isReferralCode(code: string): boolean {
  return /^SPARKY-[A-Z0-9]{5}$/.test(code.trim().toUpperCase());
}
