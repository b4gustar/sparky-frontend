import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";
import { CourseId } from "@/types/learning";

interface CourseState {
  selectedCourse: CourseId | null;
  setSelectedCourse: (id: CourseId) => void;
  clearSelectedCourse: () => void;
}

export const useCourseStore = create<CourseState>()(
  persist(
    (set) => ({
      selectedCourse: null,
      setSelectedCourse: (id) => set({ selectedCourse: id }),
      clearSelectedCourse: () => set({ selectedCourse: null }),
    }),
    {
      name: persistKey("course"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);
