import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { DemoTour } from "@/components/demo/DemoTour";
import { Mascot } from "@/components/illustrations/Mascot";
import { colors } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { DEMO_ERRORS, type DemoAccess, openDemo } from "@/lib/demo";

/** Demo by a link from the admin panel («Демо-доступ»): sparky.plus/demo/<token>. No sign-in needed. */
export default function DemoScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const [access, setAccess] = useState<DemoAccess | null>(null);

  useEffect(() => {
    let alive = true;
    openDemo(String(token ?? "")).then((result) => {
      if (alive) setAccess(result);
    });
    return () => {
      alive = false;
    };
  }, [token]);

  if (access?.ok) return <DemoTour token={String(token)} endsAt={access.endsAt} promoEndsAt={access.promoEndsAt} />;

  const problem = access && !access.ok ? DEMO_ERRORS[access.error] : null;
  return (
    <View style={styles.root}>
      <LinearGradient colors={["#FF8A00", "#FF5E8A", "#8B5CF6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.card}>
        <Mascot size={150} pose={problem ? "sleep" : "wave"} />
        {problem ? (
          <>
            <AppText variant="h2" align="center">
              {tr(problem.title)}
            </AppText>
            <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
              {tr(problem.text)}
            </AppText>
          </>
        ) : (
          <>
            <AppText variant="h2" align="center">
              {tr("Готовим демо…")}
            </AppText>
            <ActivityIndicator color={colors.primary} size="large" />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    overflow: "hidden",
  },
  card: {
    width: "100%",
    maxWidth: 440,
    alignItems: "center",
    gap: 14,
    padding: 24,
    borderRadius: 28,
    backgroundColor: colors.white,
    boxShadow: "0px 6px 0px rgba(21, 23, 29, 0.14), 0px 18px 40px rgba(21, 23, 29, 0.18)",
  },
});
