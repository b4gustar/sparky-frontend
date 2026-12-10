import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";

export interface MentorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: "streaming" | "done" | "error";
}

interface MentorState {
  messages: MentorMessage[];
  add: (message: MentorMessage) => void;
  append: (id: string, text: string) => void;
  update: (id: string, patch: Partial<MentorMessage>) => void;
  remove: (ids: string[]) => void;
  clear: () => void;
}

const MAX_STORED_MESSAGES = 60;

export const useMentorStore = create<MentorState>()(
  persist(
    (set) => ({
      messages: [],
      add: (message) =>
        set((state) => ({ messages: [...state.messages, message].slice(-MAX_STORED_MESSAGES) })),
      append: (id, text) =>
        set((state) => ({
          messages: state.messages.map((m) => (m.id === id ? { ...m, content: m.content + text } : m)),
        })),
      update: (id, patch) =>
        set((state) => ({
          messages: state.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        })),
      remove: (ids) => set((state) => ({ messages: state.messages.filter((m) => !ids.includes(m.id)) })),
      clear: () => set({ messages: [] }),
    }),
    {
      name: persistKey("mentor"),
      storage: createJSONStorage(() => sparkyStorage),
      // A reply that was still streaming when the app closed is finished as-is.
      merge: (persisted, current) => {
        const messages = ((persisted as Partial<MentorState> | undefined)?.messages ?? []).map((m) =>
          m.status === "streaming" ? { ...m, status: m.content ? ("done" as const) : ("error" as const) } : m,
        );
        return { ...current, messages };
      },
    },
  ),
);
