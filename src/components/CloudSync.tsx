import { useEffect, useRef } from "react";

import { useAppAuth, usePersistHydrated } from "@/lib/auth";
import { startCloudSync } from "@/lib/cloudSync";
import { useCourseStore } from "@/store/courseStore";
import { useFamilyStore } from "@/store/familyStore";
import { usePortfolioStore } from "@/store/portfolioStore";
import { useProfileStore } from "@/store/profileStore";
import { useProgressStore } from "@/store/progressStore";
import { useSyncStore } from "@/store/syncStore";
import { useWalletStore } from "@/store/walletStore";

/** All stores the sync reads and writes have loaded from storage. */
function useSyncedStoresHydrated(): boolean {
  const progress = usePersistHydrated(useProgressStore);
  const wallet = usePersistHydrated(useWalletStore);
  const profile = usePersistHydrated(useProfileStore);
  const course = usePersistHydrated(useCourseStore);
  const portfolio = usePersistHydrated(usePortfolioStore);
  const family = usePersistHydrated(useFamilyStore);
  const sync = usePersistHydrated(useSyncStore);
  return progress && wallet && profile && course && portfolio && family && sync;
}

/** Keeps the signed-in student's progress in their account (Clerk only; rendered from the root layout). */
export function CloudSync() {
  const { mode, isLoaded, isSignedIn, user, getToken } = useAppAuth();
  const hydrated = useSyncedStoresHydrated();
  const tokenRef = useRef(getToken);
  useEffect(() => {
    tokenRef.current = getToken;
  }, [getToken]);

  const userId = mode === "clerk" && isLoaded && isSignedIn ? (user?.id ?? null) : null;
  useEffect(() => {
    if (!userId || !hydrated) return;
    return startCloudSync(userId, () => tokenRef.current());
  }, [userId, hydrated]);

  return null;
}

/** False while a signed-in student's progress is still loading from the account (the entry screen waits). */
export function useCloudReady(): boolean {
  const { mode, isSignedIn, user } = useAppAuth();
  const readyFor = useSyncStore((s) => s.readyFor);
  if (mode !== "clerk" || !isSignedIn) return true;
  return Boolean(user) && readyFor === user?.id;
}
