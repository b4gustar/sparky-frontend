import { type Rank, rankFor } from "@/data/ranks";

// Full-screen celebrations after a lesson, test or project (src/components/celebrate/):
// Спарки flying into the counter → rank-up transformation → streak milestone.

const STREAK_MILESTONES = [1, 7, 14, 30, 50];

/** The streak milestone this exact streak reaches (1, 7, 14, 30, 50, 100, 200…), or null. */
export function streakMilestone(streak: number): number | null {
  if (STREAK_MILESTONES.includes(streak)) return streak;
  if (streak >= 100 && streak % 100 === 0) return streak;
  return null;
}

/** The ranks before and after a session that brought `xpGained` (null when the rank didn't change). */
export function rankUp(totalXp: number, xpGained: number): { from: Rank; to: Rank } | null {
  const from = rankFor(Math.max(0, totalXp - xpGained)).rank;
  const to = rankFor(totalXp).rank;
  return to.level > from.level ? { from, to } : null;
}
