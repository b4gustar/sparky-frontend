import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { ArtImage } from "@/components/illustrations/Art";
import { ProgressBar } from "@/components/ProgressBar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { colors, radius } from "@/constants/theme";
import { MedalStatus, useMedals } from "@/lib/medals";
import { tr } from "@/i18n/ui";

function MedalRow({ status }: { status: MedalStatus }) {
  const { medal, earned, current, target } = status;
  const hidden = medal.secret && !earned;
  return (
    <View style={[styles.row, earned && styles.rowEarned]}>
      <ArtImage id={medal.art} size={60} muted={!earned} label={hidden ? tr("Секретная медаль") : tr(medal.name)} />
      <View style={styles.flex}>
        <AppText variant="h4" weight="extrabold" color={earned ? colors.text : colors.textSecondary}>
          {hidden ? tr("Секретная медаль") : tr(medal.name)}
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary}>
          {hidden ? tr("Узнаешь, когда получишь") : tr(medal.condition)}
        </AppText>
        {!earned && !hidden && !medal.soon && target > 1 && (
          <View style={styles.progress}>
            <View style={styles.flex}>
              <ProgressBar progress={current / target} height={6} />
            </View>
            <AppText variant="caption" weight="bold">
              {current}/{target}
            </AppText>
          </View>
        )}
      </View>
      {earned && (
        <View style={styles.badge}>
          <AppText variant="caption" weight="extrabold" color={colors.white}>
            {tr("Есть")}
          </AppText>
        </View>
      )}
    </View>
  );
}

export default function MedalsScreen() {
  const statuses = useMedals();
  const earned = statuses.filter((s) => s.earned);
  const ahead = statuses.filter((s) => !s.earned && !s.medal.soon);
  const soon = statuses.filter((s) => !s.earned && s.medal.soon);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title={tr("Медали")} fallback="/(tabs)/profile" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <AppText variant="body" color={colors.textSecondary}>
          {tr("Медали дают за учёбу и регулярность. Получено {n} из {total}.", { n: earned.length, total: statuses.length })}
        </AppText>
        {earned.length > 0 && (
          <>
            <AppText variant="h4" weight="extrabold" style={styles.section}>
              {tr("Получено")}
            </AppText>
            {earned.map((s) => (
              <MedalRow key={s.medal.id} status={s} />
            ))}
          </>
        )}
        {ahead.length > 0 && (
          <>
            <AppText variant="h4" weight="extrabold" style={styles.section}>
              {tr("Впереди")}
            </AppText>
            {ahead.map((s) => (
              <MedalRow key={s.medal.id} status={s} />
            ))}
          </>
        )}
        {soon.length > 0 && (
          <>
            <AppText variant="h4" weight="extrabold" style={styles.section}>
              {tr("Скоро в Sparky")}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {tr("Дуэли, лиги и эфиры появятся в следующих версиях.")}
            </AppText>
            {soon.map((s) => (
              <MedalRow key={s.medal.id} status={s} />
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 10,
  },
  section: {
    marginTop: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 12,
  },
  rowEarned: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryTint,
  },
  progress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  badge: {
    backgroundColor: colors.success,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
