import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { DEFAULT_REMINDER_TIME } from "@/lib/reminderPlan";
import { persistKey, sparkyStorage } from "@/lib/storage";

// Daily study reminder settings of THIS device (local notifications; not synced to the account —
// another phone has its own permission). Scheduling: src/lib/reminders.ts.

interface ReminderState {
  /** The student turned reminders on (and the system allowed notifications at that moment). */
  enabled: boolean;
  /** The friendly «Напоминать тебе?» question after the first lesson was answered. */
  asked: boolean;
  hour: number;
  minute: number;
  setEnabled: (enabled: boolean) => void;
  markAsked: () => void;
  setTime: (hour: number, minute: number) => void;
}

export const useReminderStore = create<ReminderState>()(
  persist(
    (set) => ({
      enabled: false,
      asked: false,
      ...DEFAULT_REMINDER_TIME,
      setEnabled: (enabled) => set({ enabled, asked: true }),
      markAsked: () => set({ asked: true }),
      setTime: (hour, minute) => set({ hour, minute }),
    }),
    {
      name: persistKey("reminders"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);
