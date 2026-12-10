import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppText } from "@/components/AppText";
import { SparkCoin } from "@/components/illustrations/Rewards";
import { ProgressBar } from "@/components/ProgressBar";
import { colors, radius, shadows, sheet } from "@/constants/theme";
import { challengeProgress, daysLeft } from "@/data/challenges";
import { formatSparks, monthlyCap, rewardFor } from "@/lib/sparks";
import { usePlan } from "@/store/familyStore";
import { useProgressStore } from "@/store/progressStore";
import { useWalletStore } from "@/store/walletStore";
import { tr, trPlural } from "@/i18n/ui";

/** Weekly challenges on Home: progress, days left and a button to collect the reward. */
export function ChallengesCard() {
  const days = useProgressStore((s) => s.days);
  const rewarded = useWalletStore((s) => s.rewarded);
  const earn = useWalletStore((s) => s.earn);
  const plan = usePlan();
  const [note, setNote] = useState("");
  const items = challengeProgress(days);
  const reward = rewardFor("challenge", plan);
  const left = daysLeft();

  const collect = (key: string, title: string) => {
    const paid = earn({ key, kind: "bonus", amount: reward, title: `Челлендж «${title}»`, cap: monthlyCap(plan) });
    setNote(paid > 0 ? tr("+{sparks} — отличная неделя!", { sparks: formatSparks(paid) }) : tr("Лимит Спарков на этот месяц уже набран"));
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <AppText variant="h4" weight="extrabold" style={styles.flex}>
          {tr("Челленджи недели")}
        </AppText>
        <AppText variant="caption" weight="bold" color={colors.textSecondary}>
          {tr("ещё {n} {days}", { n: left, days: trPlural(left, ["день", "дня", "дней"]) })}
        </AppText>
      </View>
      {items.map(({ challenge, current, done, rewardKey }) => {
        const claimed = Boolean(rewarded[rewardKey]);
        return (
          <View key={challenge.id} style={styles.row}>
            <Text style={styles.emoji}>{challenge.emoji}</Text>
            <View style={styles.flex}>
              <AppText variant="body" weight="bold">
                {tr(challenge.title)}
              </AppText>
              <View style={styles.progress}>
                <View style={styles.flex}>
                  <ProgressBar progress={current / challenge.target} height={7} color={done ? colors.success : colors.primary} />
                </View>
                <AppText variant="caption" weight="bold">
                  {current}/{challenge.target}
                </AppText>
              </View>
            </View>
            {claimed ? (
              <View style={styles.claimed}>
                <AppText variant="caption" weight="extrabold" color={colors.success}>
                  {tr("✓ Готово")}
                </AppText>
              </View>
            ) : done ? (
              <Pressable
                onPress={() => collect(rewardKey, challenge.title)}
                style={({ pressed }) => [styles.collect, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={tr("Забрать {sparks}", { sparks: formatSparks(reward) })}
              >
                <SparkCoin size={16} />
                <AppText variant="caption" weight="extrabold" color={colors.onPrimary}>
                  {tr("Забрать")}
                </AppText>
              </Pressable>
            ) : (
              <View style={styles.reward}>
                <SparkCoin size={16} />
                <AppText variant="caption" weight="extrabold" color={colors.primaryDark}>
                  +{reward}
                </AppText>
              </View>
            )}
          </View>
        );
      })}
      {note ? (
        <AppText variant="bodySm" weight="semibold" color={colors.primaryDark}>
          {note}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  card: {
    borderRadius: radius.xl,
    padding: 16,
    gap: 14,
    ...sheet,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  emoji: {
    fontSize: 26,
  },
  progress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  reward: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  collect: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 2,
    borderColor: colors.ink,
    ...shadows.primary,
  },
  claimed: {
    backgroundColor: colors.greenSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pressed: {
    opacity: 0.85,
  },
});
