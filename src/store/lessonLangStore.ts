import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";

// «Язык» in the profile: the interface, lessons, terms and course names in Russian, Kazakh or
// English. A device setting (not synced); see src/lib/lessonLang.tsx and src/i18n/ui.ts.

export type LessonLang = "ru" | "kk" | "en";

interface LessonLangState {
  lang: LessonLang;
  setLang: (lang: LessonLang) => void;
}

export const useLessonLangStore = create<LessonLangState>()(
  persist(
    (set) => ({
      lang: "ru",
      setLang: (lang) => set({ lang }),
    }),
    {
      name: persistKey("lesson-lang"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);
