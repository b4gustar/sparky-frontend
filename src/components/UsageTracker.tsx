import { useEffect } from "react";

import { useAppAuth } from "@/lib/auth";
import { setUsageToken, startUsage } from "@/lib/usage";

/** Counts installs and time in the app for the admin's «Аналитика» (src/lib/usage.ts). Renders nothing. */
export function UsageTracker() {
  const { getToken, mode } = useAppAuth();

  // Only a Clerk session links the install to an account; demo and guest modes stay anonymous.
  useEffect(() => {
    setUsageToken(mode === "clerk" ? () => getToken().catch(() => null) : async () => null);
  }, [getToken, mode]);

  useEffect(() => startUsage(), []);

  return null;
}
