import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { tr } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { colors } from "@/constants/theme";
import { buildUnitTest, getUnit, getUnitLessons } from "@/data";
import { XP_REWARDS } from "@/data/ranks";
import { useFullAccess } from "@/lib/access";
import { useProgressStore } from "@/store/progressStore";

const TEST_XP = XP_REWARDS.test;

const leave = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)"));

/** Unit test: 8 random questions from the unit's lessons, pass at 70% → Спарки. */
export default function UnitTestScreen() {
  const { unitId } = useLocalSearchParams<{ unitId: string }>();
  const unit = getUnit(unitId);
  const [steps] = useState(() => (unit ? buildUnitTest(unit) : []));
  const ready = useProgressStore((s) => (unit ? getUnitLessons(unit).every((l) => s.completedLessons[l.id]) : false));
  const full = useFullAccess();

  // Tests are outside the free trial (src/lib/access.ts).
  if (!full) return <Redirect href="/unlock" />;

  if (!unit || steps.length === 0 || !ready) {
    return (
      <View style={styles.empty}>
        <Mascot size={130} pose="think" />
        <AppText variant="h3" align="center">
          {unit ? tr("Сначала пройди все уроки темы") : tr("Тест не найден")}
        </AppText>
        <Button title={tr("К урокам")} onPress={leave} />
      </View>
    );
  }

  return <LessonPlayer steps={steps} mode="test" baseXp={TEST_XP} unitId={unit.id} onExit={leave} />;
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: colors.background,
  },
});
