import { Redirect, Stack } from "expo-router";

import { useAppAuth } from "@/lib/auth";

export default function AuthLayout() {
  const { isLoaded, isSignedIn } = useAppAuth();

  if (!isLoaded) return null;
  if (isSignedIn) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
