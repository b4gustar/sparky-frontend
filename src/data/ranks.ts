import type { ArtId } from "@/components/illustrations/Art";

// Ranks from the spec (Spark_TZ 8.1): the rank depends on total XP and the cat Sparky grows with
// it through 6 stages. The spec's thresholds are 10× higher: a lesson here gives 10–15 XP, so
// they are scaled down for the prototype's content.

export interface CatStage {
  id: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  /** The same stage for a girl cat (avatars with `female`). */
  nameF: string;
  art: ArtId;
}

export const CAT_STAGES: CatStage[] = [
  { id: 1, name: "Котёнок", nameF: "Котёнок", art: "stage-1" },
  { id: 2, name: "Кот-ученик", nameF: "Кошка-ученица", art: "stage-2" },
  { id: 3, name: "Кот с ноутбуком", nameF: "Кошка с ноутбуком", art: "stage-3" },
  { id: 4, name: "Кот в худи", nameF: "Кошка в худи", art: "stage-4" },
  { id: 5, name: "Кот-киборг", nameF: "Кошка-киборг", art: "stage-5" },
  { id: 6, name: "Золотой кот", nameF: "Золотая кошка", art: "stage-6" },
];

export interface Rank {
  level: number;
  name: string;
  xp: number;
  stage: CatStage["id"];
}

export const RANKS: Rank[] = [
  { level: 1, name: "Новичок", xp: 0, stage: 1 },
  { level: 2, name: "Стажёр", xp: 50, stage: 1 },
  { level: 3, name: "Джуниор", xp: 150, stage: 2 },
  { level: 4, name: "Кодер", xp: 350, stage: 2 },
  { level: 5, name: "Мидл", xp: 700, stage: 3 },
  { level: 6, name: "Хакер", xp: 1200, stage: 3 },
  { level: 7, name: "Сеньор", xp: 2000, stage: 4 },
  { level: 8, name: "Архитектор", xp: 3200, stage: 4 },
  { level: 9, name: "Тимлид", xp: 5000, stage: 5 },
  { level: 10, name: "Легенда IT", xp: 8000, stage: 6 },
];

/** XP besides a lesson's own `xp`: bonus for a lesson without mistakes, a unit test, a practice. */
export const XP_REWARDS = { perfectBonus: 5, test: 20, practice: 10 } as const;

export function getStage(id: CatStage["id"]): CatStage {
  return CAT_STAGES[id - 1];
}

export interface RankProgress {
  rank: Rank;
  next: Rank | null;
  /** 0…1 progress from the current rank to the next one (1 on the last rank). */
  progress: number;
  /** XP left to the next rank. */
  left: number;
}

export function rankFor(xp: number): RankProgress {
  const rank = [...RANKS].reverse().find((r) => xp >= r.xp) ?? RANKS[0];
  const next = RANKS[rank.level] ?? null;
  if (!next) return { rank, next, progress: 1, left: 0 };
  return { rank, next, progress: (xp - rank.xp) / (next.xp - rank.xp), left: next.xp - xp };
}
