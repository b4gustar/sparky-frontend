import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { getPlan } from "@/data/plans";
import { PlanId } from "@/types/learning";

import { AppText } from "./AppText";
import { Button } from "./Button";
import { tr } from "@/i18n/ui";

interface LockedFeatureProps {
  plan: PlanId;
  title: string;
  text: string;
}

/** Shown instead of a feature the current plan doesn't include. */
export function LockedFeature({ plan, title, text }: LockedFeatureProps) {
  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <Ionicons name="lock-closed" size={20} color={colors.primary} />
      </View>
      <View style={styles.text}>
        <AppText variant="caption" color={colors.primaryDark}>
          {tr("Тариф «{plan}»", { plan: tr(getPlan(plan).name) })}
        </AppText>
        <AppText variant="h4" weight="extrabold">
          {title}
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary}>
          {text}
        </AppText>
      </View>
      <Button title={tr("Смотреть тарифы")} size="sm" variant="secondary" onPress={() => router.push("/plans")} />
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
