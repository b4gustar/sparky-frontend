import AsyncStorage from "@react-native-async-storage/async-storage";

import { useCelebrateStore } from "@/store/celebrateStore";
import { useCourseStore } from "@/store/courseStore";
import { useDemoGuestStore } from "@/store/demoGuestStore";
import { useFamilyStore } from "@/store/familyStore";
import { useLessonLangStore } from "@/store/lessonLangStore";
import { useMentorStore } from "@/store/mentorStore";
import { usePortfolioStore } from "@/store/portfolioStore";
import { useProfileStore } from "@/store/profileStore";
import { useProgressStore } from "@/store/progressStore";
import { useReminderStore } from "@/store/reminderStore";
import { useSyncStore } from "@/store/syncStore";
import { useWalletStore } from "@/store/walletStore";

import { persistKey } from "./storage";

// Вход в приложение демо-аккаунтом и выход из него. Гость начинает с чистого листа, а данные,
// которые уже были на устройстве, лежат в резервной копии и возвращаются при выходе как были —
// поэтому демо никогда не попадает в настоящий аккаунт (и в синхронизацию с облаком).

const BACKUP = persistKey("demo-backup");

interface PersistedStore {
  getInitialState: () => unknown;
  setState: (state: never, replace: true) => void;
  persist: { getOptions: () => { name?: string }; rehydrate: () => Promise<void> | void };
}

const STORES = [
  useProgressStore,
  useWalletStore,
  useProfileStore,
  useCourseStore,
  usePortfolioStore,
  useMentorStore,
  useFamilyStore,
  useSyncStore,
  useLessonLangStore,
  useCelebrateStore,
  useReminderStore,
] as unknown as PersistedStore[];

const keyOf = (store: PersistedStore) => store.persist.getOptions().name ?? "";
const resetStore = (store: PersistedStore) => store.setState(store.getInitialState() as never, true);

/** Opens the app as a demo guest until `endsAt`; the device's own data waits in a backup. */
export async function startDemoGuest(token: string, endsAt: number): Promise<void> {
  const already = useDemoGuestStore.getState().session;
  if (!already && (await AsyncStorage.getItem(BACKUP)) === null) {
    const backup: Record<string, string | null> = {};
    for (const store of STORES) backup[keyOf(store)] = await AsyncStorage.getItem(keyOf(store));
    await AsyncStorage.setItem(BACKUP, JSON.stringify(backup));
    for (const store of STORES) resetStore(store);
  }
  // The guest starts on the Python path with the classic Sparky avatar, like a new student.
  useCourseStore.getState().setSelectedCourse("python");
  if (!useProfileStore.getState().avatar) useProfileStore.getState().setAvatar("sparky");
  useDemoGuestStore.getState().setSession({ token, endsAt });
}

/** Leaves the demo: the guest's data is dropped and the device's own data comes back. */
export async function endDemoGuest(): Promise<void> {
  const raw = await AsyncStorage.getItem(BACKUP);
  const backup = raw ? (JSON.parse(raw) as Record<string, string | null>) : {};
  for (const store of STORES) {
    const key = keyOf(store);
    resetStore(store);
    if (backup[key] != null) await AsyncStorage.setItem(key, backup[key] as string);
    else await AsyncStorage.removeItem(key);
    await store.persist.rehydrate();
  }
  await AsyncStorage.removeItem(BACKUP);
  useDemoGuestStore.getState().setSession(null);
}
