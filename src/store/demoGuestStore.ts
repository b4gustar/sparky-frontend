import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";

// Демо-аккаунт по ссылке из админки: после тура (/demo/<token>) ребёнок попадает в само приложение
// гостем до `endsAt`. Пока сессия есть и никто не вошёл, useAppAuth() отдаёт гостя (mode "guest").
// Запуск и выход — src/lib/demoGuest.ts (там же резервная копия данных устройства).

export interface DemoGuestSession {
  token: string;
  /** When the demo ends, on this device's clock (ms). */
  endsAt: number;
}

interface DemoGuestState {
  session: DemoGuestSession | null;
  /** The link was revoked or ran out — the app shows the «время вышло» screen. */
  ended: boolean;
  setSession: (session: DemoGuestSession | null) => void;
  setEnded: (ended: boolean) => void;
}

export const useDemoGuestStore = create<DemoGuestState>()(
  persist(
    (set) => ({
      session: null,
      ended: false,
      setSession: (session) => set({ session, ended: false }),
      setEnded: (ended) => set({ ended }),
    }),
    {
      name: persistKey("demo-guest"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);
