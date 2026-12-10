import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { tr } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { colors } from "@/constants/theme";
import { getCourseLessons, getExerciseSteps, getStepsByKeys } from "@/data";
import { XP_REWARDS } from "@/data/ranks";
import { useFullAccess } from "@/lib/access";
import { shuffled } from "@/lib/exercise";
import { useCourseStore } from "@/store/courseStore";
import { useProgressStore } from "@/store/progressStore";
import { SessionStep } from "@/types/learning";

const PRACTICE_XP = XP_REWARDS.practice;

/** Builds the session once, so progress updates don't reshuffle it mid-way. */
function buildSession(mode: string | undefined): SessionStep[] {
  const courseId = useCourseStore.getState().selectedCourse;
  const { mistakes, completedLessons } = useProgressStore.getState();
  if (!courseId) return [];

  if (mode === "mistakes") {
    return shuffled(getStepsByKeys(mistakes).filter((s) => s.courseId === courseId)).slice(0, 10);
  }
  const done = getCourseLessons(courseId).filter((l) => completedLessons[l.id]);
  return shuffled(getExerciseSteps(done)).slice(0, 5);
}

const leave = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)"));

export default function PracticeSessionScreen() {
  const { mode } = useLocalSearchParams<{ mode: string }>();
  const [steps] = useState(() => buildSession(mode));
  const full = useFullAccess();

  if (!full) return <Redirect href="/unlock" />;

  if (steps.length === 0) {
    return (
      <View style={styles.empty}>
        <Mascot size={130} pose="cheer" />
        <AppText variant="h3" align="center">
          {mode === "mistakes" ? tr("Ошибок нет — всё исправлено!") : tr("Сначала пройди хотя бы один урок")}
        </AppText>
        <Button title={tr("Назад")} onPress={leave} />
      </View>
    );
  }

  return <LessonPlayer steps={steps} mode="practice" baseXp={PRACTICE_XP} onExit={leave} />;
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
