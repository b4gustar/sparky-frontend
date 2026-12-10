import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, sticker } from "@/constants/theme";
import { getPlan, isPaidPlan, PLANS } from "@/data/plans";
import { formatNumber } from "@/lib/sparks";
import { usePlan } from "@/store/familyStore";
import { earnedThisMonth, useWalletStore } from "@/store/walletStore";

import { AppText } from "./AppText";
import { SparkCoin } from "./illustrations/Rewards";
import { ProgressBar } from "./ProgressBar";
import { tr } from "@/i18n/ui";

/** «Баланс Спарков» — the orange sticker card: balance and this month's progress. */
export function SparksCard({ onPress }: { onPress?: () => void }) {
  const balance = useWalletStore((s) => s.balance);
  const earned = useWalletStore(earnedThisMonth);
  const plan = usePlan();
  const cap = getPlan(plan).sparkCap;
  const paid = isPaidPlan(plan);

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]} testID="sparks-card">
      <View style={styles.inner}>
        <View style={styles.coin}>
          <SparkCoin size={92} />
        </View>
        <AppText variant="bodySm" weight="extrabold" color={colors.onPrimary}>
          {tr("Баланс Спарков")}
        </AppText>
        <Text style={styles.balance}>{formatNumber(balance)}</Text>
        <AppText variant="bodySm" color={colors.onPrimary}>
          {earned >= cap
            ? tr("Лимит месяца собран: {cap}", { cap: formatNumber(cap) })
            : tr("Заработано {n} из {cap} в этом месяце", { n: formatNumber(earned), cap: formatNumber(cap) })}
        </AppText>
        <View style={styles.progress}>
          <View style={styles.track}>
            <ProgressBar progress={earned / cap} color={colors.ink} trackColor={colors.white} height={8} />
          </View>
        </View>
        {!paid && (
          <AppText variant="caption" weight="bold" color={colors.onPrimary} style={styles.hint}>
            {tr("На платном тарифе — до {cap} в месяц", { cap: formatNumber(PLANS.standard.sparkCap) })}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    ...sticker(5),
  },
  inner: {
    borderRadius: radius.xl - 2,
    padding: 18,
    overflow: "hidden",
  },
  pressed: {
    transform: [{ translateY: 3 }],
    boxShadow: `0px 2px 0px ${colors.ink}`,
  },
  coin: {
    position: "absolute",
    right: -16,
    top: -14,
    transform: [{ rotate: "-12deg" }],
  },
  balance: {
    fontFamily: fonts.displayBold,
    fontSize: 40,
    lineHeight: 48,
    color: colors.onPrimary,
    marginTop: 2,
  },
  progress: {
    marginTop: 10,
  },
  track: {
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    overflow: "hidden",
  },
  hint: {
    marginTop: 8,
  },
});
