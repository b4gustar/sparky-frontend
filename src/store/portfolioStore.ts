import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";
import { createId } from "@/lib/date";
import { CourseId } from "@/types/learning";

// The student's portfolio: finished course projects and their own work (a game, a site, a design).

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  link: string | null;
  courseId: CourseId | null;
  /** Set for projects from the course list (they pay Спарки). */
  projectId: string | null;
  sparks: number;
  createdAt: string;
}

interface PortfolioState {
  items: PortfolioItem[];
  add: (item: Omit<PortfolioItem, "id" | "createdAt">) => void;
  remove: (id: string) => void;
}

export const usePortfolioStore = create<PortfolioState>()(
  persist(
    (set) => ({
      items: [],
      add: (item) =>
        set((state) => ({
          items: [{ ...item, id: createId(), createdAt: new Date().toISOString() }, ...state.items],
        })),
      remove: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
    }),
    {
      name: persistKey("portfolio"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);
