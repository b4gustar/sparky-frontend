import { effectivePlan } from "@/data/plans";
import { familyPlan, useFamilyStore } from "@/store/familyStore";
import { useProgressStore } from "@/store/progressStore";
import { useWalletStore } from "@/store/walletStore";

import { dayKey } from "./date";
import { DAILY_SPARK_CAP, monthlyCap, rewardFor } from "./sparks";

/**
 * Спарки for reaching today's XP goal (the goal is set in the profile), once a day. Call it after
 * XP was added (a lesson, test, practice, cards). Returns what was paid now, 0 otherwise.
 */
export function payDailyGoal(): number {
  const progress = useProgressStore.getState();
  const today = dayKey();
  const xpToday = progress.daily.date === today ? progress.daily.xp : 0;
  if (xpToday < progress.dailyGoal) return 0;
  const plan = effectivePlan(familyPlan(useFamilyStore.getState()));
  return useWalletStore.getState().earn({
    key: `goal:${today}`,
    kind: "bonus",
    amount: rewardFor("dailyGoal", plan),
    title: "Цель дня выполнена",
    cap: monthlyCap(plan),
    dailyCap: DAILY_SPARK_CAP,
  });
}
