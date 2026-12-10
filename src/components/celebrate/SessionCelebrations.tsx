import { useEffect, useState } from "react";

import { type Rank } from "@/data/ranks";
import { rankUp, streakMilestone } from "@/lib/celebrate";
import { useCelebrateStore } from "@/store/celebrateStore";
import { useProgressStore } from "@/store/progressStore";

import { RankUpCelebration } from "./RankUpCelebration";
import { type SparksLine, SparksCelebration } from "./SparksCelebration";
import { StreakCelebration } from "./StreakCelebration";

export type { SparksLine };

// Full-screen moments after a finished lesson, test or project, one after another:
// Спарки → new rank → streak milestone. Mount it once the session is saved (progress and wallet
// already updated) in a full-screen parent; every moment closes with a tap.

type Moment =
  | { kind: "sparks"; lines: SparksLine[] }
  | { kind: "rank"; from: Rank; to: Rank }
  | { kind: "streak"; streak: number };

interface SessionCelebrationsProps {
  /** Спарки paid by this session (empty or zero lines are skipped). */
  sparks?: SparksLine[];
  /** XP the session brought (already in the progress store). */
  xpGained?: number;
  /** The streak after the session; a new milestone (1, 7, 14, 30, 50, 100…) is celebrated once. */
  streak?: number;
  /** Lets the summary underneath show first. */
  delay?: number;
}

export function SessionCelebrations({ sparks = [], xpGained = 0, streak = 0, delay = 650 }: SessionCelebrationsProps) {
  const totalXp = useProgressStore((s) => s.totalXp);
  const seenStreaks = useCelebrateStore((s) => s.streakMilestones);
  const markStreakMilestone = useCelebrateStore((s) => s.markStreakMilestone);
  // Decided once, on mount: what this session achieved.
  const [queue] = useState<Moment[]>(() => {
    const moments: Moment[] = [];
    const lines = sparks.filter((line) => line.amount > 0);
    if (lines.length > 0) moments.push({ kind: "sparks", lines });
    const up = xpGained > 0 ? rankUp(totalXp, xpGained) : null;
    if (up) moments.push({ kind: "rank", ...up });
    const milestone = streakMilestone(streak);
    if (milestone && !seenStreaks.includes(milestone)) moments.push({ kind: "streak", streak: milestone });
    return moments;
  });
  const [index, setIndex] = useState(-1);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    for (const moment of queue) if (moment.kind === "streak") markStreakMilestone(moment.streak);
    if (queue.length === 0) return;
    const id = setTimeout(() => setIndex(0), delay);
    return () => clearTimeout(id);
  }, [queue, markStreakMilestone, delay]);

  const moment = index >= 0 ? queue[index] : undefined;
  if (!moment) return null;
  // Fade the current moment out, then show the next one.
  const next = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => {
      setLeaving(false);
      setIndex((i) => i + 1);
    }, 210);
  };
  switch (moment.kind) {
    case "sparks":
      return <SparksCelebration key={index} lines={moment.lines} onDone={next} leaving={leaving} />;
    case "rank":
      return <RankUpCelebration key={index} from={moment.from} to={moment.to} onDone={next} leaving={leaving} />;
    case "streak":
      return <StreakCelebration key={index} streak={moment.streak} onDone={next} leaving={leaving} />;
  }
}
