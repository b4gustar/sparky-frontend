import { StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { getPlan, isPaidPlan, SUBSCRIPTIONS_ENABLED } from "@/data/plans";
import { PlanId } from "@/types/learning";

import { AppText } from "./AppText";
import { tr } from "@/i18n/ui";

/** "Старт" / "Про" pill; paid plans are dark with orange text, like the deck. Hidden while subscriptions are off. */
export function PlanBadge({ plan, prefix = "" }: { plan: PlanId; prefix?: string }) {
  if (!SUBSCRIPTIONS_ENABLED) return null;
  const paid = isPaidPlan(plan);
  return (
    <View style={[styles.badge, paid ? styles.paid : styles.free]}>
      <AppText variant="caption" weight="extrabold" color={paid ? colors.primary : colors.textSecondary}>
        {prefix}
        {tr(getPlan(plan).name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  paid: {
    backgroundColor: colors.dark,
  },
  free: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
