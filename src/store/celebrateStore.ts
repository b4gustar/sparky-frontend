import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";

// Which full-screen celebrations the student has already seen on this device (src/lib/celebrate.ts).
// Device-only on purpose (not part of CloudState): seeing a milestone twice on two devices is fine.

interface CelebrateState {
  /** Streak milestones (1, 7, 14, 30, 50, 100, 200…) already celebrated. */
  streakMilestones: number[];
  markStreakMilestone: (milestone: number) => void;
}

export const useCelebrateStore = create<CelebrateState>()(
  persist(
    (set) => ({
      streakMilestones: [],
      markStreakMilestone: (milestone) =>
        set((state) =>
          state.streakMilestones.includes(milestone) ? state : { streakMilestones: [...state.streakMilestones, milestone] },
        ),
    }),
    {
      name: persistKey("celebrate"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);
