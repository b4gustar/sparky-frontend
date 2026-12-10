import { createContext, useContext } from "react";

import type { LessonLang } from "@/store/lessonLangStore";

// The interface language applied right now (provided by LessonLangGate in src/lib/lessonLang.tsx).
// A separate module so lessonText.ts doesn't import the content data.

export const ActiveLessonLang = createContext<LessonLang>("ru");

/** Russian until the saved setting has been read. */
export function useActiveLessonLang(): LessonLang {
  return useContext(ActiveLessonLang);
}
