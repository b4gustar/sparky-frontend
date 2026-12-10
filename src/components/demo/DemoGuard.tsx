import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, usePathname } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Mascot } from "@/components/illustrations/Mascot";
import { colors, fonts } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { useAppAuth } from "@/lib/auth";
import { checkDemo, formatLeft } from "@/lib/demo";
import { endDemoGuest } from "@/lib/demoGuest";
import { useDemoGuestStore } from "@/store/demoGuestStore";

// Над всем приложением, пока ребёнок в демо-аккаунте: плашка «ДЕМО · 12:34», раз в минуту проверка
// ссылки (её могли отозвать), а когда время вышло — экран «Демо-время закончилось» поверх всего.
// На регистрацию демо не уводит: выйти можно только явно, кнопкой «Выйти из демо».

export function DemoGuard() {
  const { mode } = useAppAuth();
  const session = useDemoGuestStore((s) => s.session);
  const ended = useDemoGuestStore((s) => s.ended);
  const setEnded = useDemoGuestStore((s) => s.setEnded);
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());
  const active = mode === "guest" && session !== null;

  useEffect(() => {
    if (!active || !session) return;
    const tick = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= session.endsAt) setEnded(true);
    }, 1000);
    const check = setInterval(() => {
      checkDemo(session.token).then((access) => {
        if (!access.ok && (access.error === "revoked" || access.error === "expired" || access.error === "not_found")) setEnded(true);
      });
    }, 60_000);
    return () => {
      clearInterval(tick);
      clearInterval(check);
    };
  }, [active, session, setEnded]);

  if (!active || !session) return null;
  const left = session.endsAt - now;

  if (ended || left <= 0) {
    return (
      <Animated.View entering={FadeIn.duration(500)} style={styles.lock}>
        <LinearGradient colors={["#8B5CF6", "#FF5E8A", "#FF8A00"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.card}>
          <Mascot size={160} pose="sleep" />
          <AppText variant="h2" align="center">
            {tr("Демо-время закончилось ⏰")}
          </AppText>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {tr("Понравилось? Напишите менеджеру, который прислал ссылку, — он поможет подключить Sparky, и учёба продолжится с этого места.")}
          </AppText>
          <Pressable
            onPress={async () => {
              await endDemoGuest();
              router.replace("/");
            }}
            hitSlop={8}
            style={styles.leave}
            accessibilityRole="button"
          >
            <AppText variant="body" weight="bold" color={colors.textMuted}>
              {tr("Выйти из демо")}
            </AppText>
          </Pressable>
        </Animated.View>
      </Animated.View>
    );
  }

  // The tour (/demo/…) has its own timer bar.
  if (pathname.startsWith("/demo")) return null;
  return (
    <View style={[styles.pillWrap, { top: insets.top + 4 }]}>
      <View style={[styles.pill, left < 60_000 && styles.pillHot]}>
        <Text style={styles.pillDemo}>{tr("ДЕМО")}</Text>
        <Ionicons name="time" size={13} color={colors.white} />
        <Text style={styles.pillTime}>{formatLeft(left)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lock: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    overflow: "hidden",
    zIndex: 1000,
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
  leave: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  pillWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    pointerEvents: "none",
    zIndex: 900,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(21, 23, 29, 0.72)",
  },
  pillHot: {
    backgroundColor: colors.error,
  },
  pillDemo: {
    fontFamily: fonts.black,
    fontSize: 11,
    letterSpacing: 1.5,
    color: colors.primary,
  },
  pillTime: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.white,
  },
});
