import { ClerkProvider, useAuth, useUser } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { ReactNode, useSyncExternalStore } from "react";

import { tr } from "@/i18n/ui";
import { useDemoAuthStore } from "@/store/demoAuthStore";
import { useDemoGuestStore } from "@/store/demoGuestStore";

import { endDemoGuest } from "./demoGuest";

// Clerk handles real accounts when EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is set.
// Without it the app runs in demo mode with a local-only account, so the whole
// app can be explored right after `npx expo start`.

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

export const isClerkEnabled = publishableKey.startsWith("pk_");

export interface AppUser {
  id: string;
  name: string | null;
  email: string | null;
  createdAt: Date | null;
}

export interface AppAuth {
  /** "guest" — a timed demo account from a /demo link (src/lib/demoGuest.ts): no sync, no Clerk. */
  mode: "clerk" | "demo" | "guest";
  isLoaded: boolean;
  isSignedIn: boolean;
  user: AppUser | null;
  signOut: () => Promise<void>;
  getToken: () => Promise<string | null>;
}

function useClerkAppAuth(): AppAuth {
  const { isLoaded, isSignedIn, signOut, getToken } = useAuth();
  const { user } = useUser();

  const metadataName = user?.unsafeMetadata?.name;
  return {
    mode: "clerk",
    isLoaded,
    isSignedIn: Boolean(isSignedIn),
    user: user
      ? {
          id: user.id,
          name: user.firstName ?? (typeof metadataName === "string" ? metadataName : null),
          email: user.primaryEmailAddress?.emailAddress ?? null,
          createdAt: user.createdAt ?? null,
        }
      : null,
    signOut: () => signOut(),
    getToken: () => getToken(),
  };
}

function useDemoAppAuth(): AppAuth {
  const user = useDemoAuthStore((s) => s.user);
  const signOut = useDemoAuthStore((s) => s.signOut);
  const isLoaded = usePersistHydrated(useDemoAuthStore);

  return {
    mode: "demo",
    isLoaded,
    isSignedIn: Boolean(user),
    user: user
      ? { id: user.id, name: user.name, email: user.email, createdAt: new Date(user.createdAt) }
      : null,
    signOut: async () => signOut(),
    getToken: async () => null,
  };
}

const useBaseAuth: () => AppAuth = isClerkEnabled ? useClerkAppAuth : useDemoAppAuth;

/** The signed-in user, regardless of whether Clerk or demo mode is active (or a demo guest). */
export function useAppAuth(): AppAuth {
  const base = useBaseAuth();
  const guest = useDemoGuestStore((s) => s.session);
  const guestLoaded = usePersistHydrated(useDemoGuestStore);
  // A real account always wins; the guest exists only while nobody is signed in.
  if (!guest || base.isSignedIn) return { ...base, isLoaded: base.isLoaded && guestLoaded };
  return {
    mode: "guest",
    isLoaded: base.isLoaded && guestLoaded,
    isSignedIn: true,
    user: { id: `guest:${guest.token.slice(0, 8)}`, name: tr("Гость"), email: null, createdAt: null },
    signOut: endDemoGuest,
    getToken: async () => null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!isClerkEnabled) return <>{children}</>;
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      tokenCache={tokenCache}
      // Свои экраны входа: иначе Clerk уводит на портал accounts.<домен>
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
    >
      {children}
    </ClerkProvider>
  );
}

/** Display name for greetings: name → part of the email → fallback. */
export function displayName(user: AppUser | null): string {
  if (user?.name) return user.name;
  if (user?.email) {
    const local = user.email.split("@")[0];
    return local.charAt(0).toUpperCase() + local.slice(1);
  }
  return tr("друг");
}

interface PersistApi {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (fn: () => void) => () => void;
  };
}

/** True once a persisted Zustand store has loaded from AsyncStorage. */
export function usePersistHydrated(store: PersistApi): boolean {
  return useSyncExternalStore(
    (onChange) => store.persist.onFinishHydration(onChange),
    () => store.persist.hasHydrated(),
    () => false,
  );
}
