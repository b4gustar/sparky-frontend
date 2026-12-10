import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { useCloudReady } from "@/components/CloudSync";
import { Mascot } from "@/components/illustrations/Mascot";
import { colors } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { useAppAuth, usePersistHydrated } from "@/lib/auth";
import { useCourseStore } from "@/store/courseStore";
import { useProfileStore } from "@/store/profileStore";
import { useProgressStore } from "@/store/progressStore";

/** After this long without the sign-in service (Clerk), say so instead of spinning forever. */
const AUTH_TIMEOUT_MS = 12_000;

function useTimedOut(waiting: boolean): boolean {
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), AUTH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [waiting]);
  return waiting && timedOut;
}

/** Entry gate: onboarding → sign up → avatar → IT test → choose a course → tabs. */
export default function Index() {
  const { isLoaded, isSignedIn } = useAppAuth();
  const authStuck = useTimedOut(!isLoaded);
  const courseReady = usePersistHydrated(useCourseStore);
  const progressReady = usePersistHydrated(useProgressStore);
  const profileReady = usePersistHydrated(useProfileStore);
  // After sign-in on a new device the progress comes from the account first
  const cloudReady = useCloudReady();
  const selectedCourse = useCourseStore((s) => s.selectedCourse);
  const avatar = useProfileStore((s) => s.avatar);

  if (!isLoaded || !courseReady || !progressReady || !profileReady || !cloudReady) {
    return (
      <View style={styles.loading}>
        <Mascot size={110} pose={authStuck ? "think" : "happy"} />
        {authStuck ? (
          <>
            <AppText variant="body" align="center" color={colors.textSecondary} style={styles.stuck}>
              {tr("Не получается связаться с сервером входа. Проверь интернет и попробуй ещё раз.")}
            </AppText>
            {Platform.OS === "web" && <Button title={tr("Обновить")} variant="outline" onPress={() => window.location.reload()} />}
          </>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </View>
    );
  }

  if (!isSignedIn) return <Redirect href="/onboarding" />;
  // The first launch starts with an avatar; then the IT test leads to the course list.
  if (!avatar) return <Redirect href={{ pathname: "/avatar", params: { first: "1" } }} />;
  if (!selectedCourse) return <Redirect href="/course-select" />;
  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: colors.background,
  },
  stuck: {
    maxWidth: 320,
  },
});
