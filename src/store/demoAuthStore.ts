import * as Crypto from "expo-crypto";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { tr } from "@/i18n/ui";
import { createId } from "@/lib/date";
import { persistKey, sparkyStorage } from "@/lib/storage";

// Local-only account used when Clerk isn't configured (demo mode). Nothing leaves the device;
// the password is kept only as a salted SHA-256 hash.

export interface DemoUser {
  id: string;
  name: string | null;
  email: string;
  createdAt: string;
  salt?: string;
  passwordHash?: string;
}

interface DemoAuthState {
  user: DemoUser | null;
  /** Accounts created on this device, so signing back in keeps the name. */
  known: Record<string, DemoUser>;
  /** Signs in to an account on this device (or creates it). Returns an error message or null. */
  signIn: (params: { email: string; password: string; name?: string | null; isNew?: boolean }) => Promise<string | null>;
  signOut: () => void;
  updateName: (name: string) => void;
  changeEmail: (email: string) => string | null;
  changePassword: (current: string, next: string) => Promise<string | null>;
}

export const MIN_DEMO_PASSWORD = 6;

async function hashPassword(salt: string, password: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);
}

async function withPassword(user: DemoUser, password: string): Promise<DemoUser> {
  const salt = createId();
  return { ...user, salt, passwordHash: await hashPassword(salt, password) };
}

const normalize = (email: string) => email.trim().toLowerCase();

export const useDemoAuthStore = create<DemoAuthState>()(
  persist(
    (set, get) => ({
      user: null,
      known: {},

      signIn: async ({ email, password, name, isNew }) => {
        const key = normalize(email);
        const existing = get().known[key];
        let user: DemoUser;
        if (existing) {
          if (isNew && existing.passwordHash) return tr("Такой аккаунт уже есть на этом устройстве — войди в него.");
          if (existing.passwordHash && existing.salt) {
            if ((await hashPassword(existing.salt, password)) !== existing.passwordHash) return tr("Неверный пароль.");
            user = { ...existing, name: name?.trim() || existing.name };
          } else {
            // Accounts from before passwords: the first password entered becomes the account's password.
            user = await withPassword({ ...existing, name: name?.trim() || existing.name }, password);
          }
        } else {
          user = await withPassword(
            { id: `demo_${createId()}`, name: name?.trim() || null, email: key, createdAt: new Date().toISOString() },
            password,
          );
        }
        set((state) => ({ user, known: { ...state.known, [key]: user } }));
        return null;
      },

      signOut: () => set({ user: null }),

      updateName: (name) =>
        set((state) => {
          if (!state.user) return state;
          const user = { ...state.user, name: name.trim() || null };
          return { user, known: { ...state.known, [user.email]: user } };
        }),

      changeEmail: (email) => {
        const { user, known } = get();
        if (!user) return tr("Сначала войди в аккаунт.");
        const key = normalize(email);
        if (key === user.email) return null;
        if (known[key]) return tr("Этот логин уже занят на этом устройстве.");
        const next = { ...user, email: key };
        const rest = { ...known };
        delete rest[user.email];
        set({ user: next, known: { ...rest, [key]: next } });
        return null;
      },

      changePassword: async (current, next) => {
        const { user } = get();
        if (!user) return tr("Сначала войди в аккаунт.");
        if (user.passwordHash && user.salt && (await hashPassword(user.salt, current)) !== user.passwordHash) {
          return tr("Текущий пароль не подходит.");
        }
        const updated = await withPassword(user, next);
        set((state) => ({ user: updated, known: { ...state.known, [updated.email]: updated } }));
        return null;
      },
    }),
    {
      name: persistKey("demo-auth"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);

export function demoHasPassword(user: DemoUser | null): boolean {
  return Boolean(user?.passwordHash);
}
