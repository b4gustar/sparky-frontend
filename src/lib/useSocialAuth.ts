import { useClerk, useSSO } from "@clerk/expo";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

import { tr } from "@/i18n/ui";
import type { SocialStrategy } from "@/components/AuthForm";

import { clerkErrorMessage } from "./clerkErrors";

WebBrowser.maybeCompleteAuthSession();

/**
 * Google / Apple sign-in through Clerk. Only use inside Clerk-backed screens.
 * Web: the regular Clerk redirect flow — Google → /sso-callback finishes the sign-in (useSSO is
 * built for native apps; in a browser its nonce flow gets blocked as suspicious in production).
 * Native: useSSO with an in-app browser session.
 */
export function useSocialAuth(onError: (message: string) => void) {
  const { startSSOFlow } = useSSO();
  const clerk = useClerk();

  return async (strategy: SocialStrategy) => {
    onError("");
    try {
      if (Platform.OS === "web") {
        const origin = window.location.origin;
        await clerk.client?.signIn.authenticateWithRedirect({
          strategy,
          redirectUrl: `${origin}/sso-callback`,
          redirectUrlComplete: `${origin}/`,
        });
        return;
      }
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy,
        redirectUrl: Linking.createURL("/"),
      });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        router.replace("/");
      }
    } catch (err) {
      onError(clerkErrorMessage(err, tr("Не получилось войти через соцсеть. Попробуй ещё раз.")));
    }
  };
}
