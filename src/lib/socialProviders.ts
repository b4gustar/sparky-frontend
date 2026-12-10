import { useEffect, useState } from "react";

import type { SocialStrategy } from "@/components/AuthForm";

// Какие соцсети включены в Clerk: спрашиваем публичный /v1/environment его Frontend API
// (адрес зашит в publishable key). Так кнопка появляется, только когда вход реально работает.

function frontendApi(): string | null {
  const key = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!key?.startsWith("pk_")) return null;
  try {
    return atob(key.split("_")[2]).replace(/\$$/, "");
  } catch {
    return null;
  }
}

let cache: SocialStrategy[] | null = null;

export function useSocialProviders(): SocialStrategy[] {
  const [list, setList] = useState<SocialStrategy[]>(cache ?? []);
  useEffect(() => {
    const host = frontendApi();
    if (cache || !host) return;
    let alive = true;
    fetch(`https://${host}/v1/environment`)
      .then((r) => r.json())
      .then((env: { user_settings?: { social?: Record<string, { enabled?: boolean; strategy?: string }> } }) => {
        const social = env.user_settings?.social ?? {};
        cache = (["oauth_google", "oauth_apple"] as const).filter((s) => social[s]?.enabled);
        if (alive) setList(cache);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return list;
}
