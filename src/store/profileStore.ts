import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";
import type { AvatarId } from "@/data/avatars";
import type { ArchetypeId } from "@/data/itTest";

// The student's look and first-launch choices: avatar, IT-test result, counters for medals.

/** Groups of interface sounds the student can turn off one by one (src/lib/sound.ts). */
export type SoundGroup = "buttons" | "answers" | "rewards";

interface ProfileState {
  avatar: AvatarId | null;
  archetype: ArchetypeId | null;
  archetypeAt: string | null;
  /** Questions sent to the mentor (the chat keeps only the last messages). */
  mentorQuestions: number;
  /** Medals the student has already been congratulated on. */
  seenMedals: string[];
  /** Interface sounds (taps, answers, rewards). */
  soundOn: boolean;
  setSoundOn: (on: boolean) => void;
  /** Sound groups switched off while sounds are on. Device setting, like `soundOn`: not synced. */
  mutedSounds: SoundGroup[];
  setSoundGroup: (group: SoundGroup, on: boolean) => void;
  /** Vibration on answers (native only). Device setting: not synced. */
  vibrationOn: boolean;
  setVibrationOn: (on: boolean) => void;
  /** План на год: часов в неделю (null — ещё не выбрано) и когда начат. */
  weeklyHours: number | null;
  planStartedAt: string | null;
  setWeeklyHours: (hours: number) => void;
  setAvatar: (avatar: AvatarId) => void;
  setArchetype: (archetype: ArchetypeId) => void;
  countMentorQuestion: () => void;
  markMedalsSeen: (ids: string[]) => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      avatar: null,
      archetype: null,
      archetypeAt: null,
      mentorQuestions: 0,
      seenMedals: [],
      soundOn: true,
      setSoundOn: (soundOn) => set({ soundOn }),
      mutedSounds: [],
      setSoundGroup: (group, on) =>
        set((state) => ({ mutedSounds: on ? state.mutedSounds.filter((g) => g !== group) : Array.from(new Set([...state.mutedSounds, group])) })),
      vibrationOn: true,
      setVibrationOn: (vibrationOn) => set({ vibrationOn }),
      weeklyHours: null,
      planStartedAt: null,
      setWeeklyHours: (weeklyHours) => set((s) => ({ weeklyHours, planStartedAt: s.planStartedAt ?? new Date().toISOString() })),
      setAvatar: (avatar) => set({ avatar }),
      setArchetype: (archetype) => set({ archetype, archetypeAt: new Date().toISOString() }),
      countMentorQuestion: () => set((state) => ({ mentorQuestions: state.mentorQuestions + 1 })),
      markMedalsSeen: (ids) =>
        set((state) => ({ seenMedals: Array.from(new Set([...state.seenMedals, ...ids])) })),
    }),
    {
      name: persistKey("profile"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);
