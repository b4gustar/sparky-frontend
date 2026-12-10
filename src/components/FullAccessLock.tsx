import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { tr } from "@/i18n/ui";

import { AppText } from "./AppText";
import { Button } from "./Button";

interface FullAccessLockProps {
  title: string;
  text: string;
  /** Where the student was: /unlock mentions it. */
  from?: string;
}

/** Shown instead of something the free trial doesn't include (src/lib/access.ts). No prices: a child asks a parent. */
export function FullAccessLock({ title, text, from }: FullAccessLockProps) {
  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <Ionicons name="lock-closed" size={20} color={colors.primary} />
      </View>
      <View style={styles.text}>
        <AppText variant="caption" color={colors.primaryDark}>
          {tr("Полный доступ")}
        </AppText>
        <AppText variant="h4" weight="extrabold">
          {title}
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary}>
          {text}
        </AppText>
      </View>
      <Button
        title={tr("Как открыть")}
        size="sm"
        icon="lock-open-outline"
        onPress={() => router.push(from ? { pathname: "/unlock", params: { from } } : "/unlock")}
        testID="full-access-unlock"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primaryTint,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    borderStyle: "dashed",
    padding: 16,
    gap: 12,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    gap: 2,
  },
});
