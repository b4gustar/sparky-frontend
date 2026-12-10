import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { CloudState } from "@/lib/cloudState";
import { persistKey, sparkyStorage } from "@/lib/storage";

// Account sync bookkeeping (src/lib/cloudSync.ts). The device's progress always equals `base`
// (the server's state at `rev`) plus changes not uploaded yet — that is what the merge relies on.

interface SyncState {
  /** Clerk user whose progress is on this device (null — progress from before the sync existed). */
  owner: string | null;
  /** Server revision `base` came from; 0 — nothing saved in the account yet. */
  rev: number;
  base: CloudState | null;
  /** Not saved: the user whose first sync after launch has finished (or given up). */
  readyFor: string | null;
}

export const useSyncStore = create<SyncState>()(
  persist(
    () => ({
      owner: null as string | null,
      rev: 0,
      base: null as CloudState | null,
      readyFor: null as string | null,
    }),
    {
      name: persistKey("sync"),
      storage: createJSONStorage(() => sparkyStorage),
      partialize: ({ owner, rev, base }) => ({ owner, rev, base }),
    },
  ),
);
