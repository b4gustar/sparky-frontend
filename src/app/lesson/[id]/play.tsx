import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { tr } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { colors } from "@/constants/theme";
import { getLesson, lessonToSession } from "@/data";
import { useLessonBlocked } from "@/lib/access";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)"));

export default function LessonPlayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = getLesson(id);
  const [steps] = useState(() => (lesson ? lessonToSession(lesson) : []));
  const blocked = useLessonBlocked(lesson?.id);

  if (lesson && blocked) return <Redirect href={`/lesson/${lesson.id}`} />;

  if (!lesson || steps.length === 0) {
    return (
      <View style={styles.missing}>
        <Mascot size={120} pose="sad" />
        <AppText variant="h3">{tr("Урок не найден")}</AppText>
        <Button title={tr("К урокам")} onPress={leave} />
      </View>
    );
  }

  return <LessonPlayer steps={steps} mode="lesson" baseXp={lesson.xp} lessonId={lesson.id} onExit={leave} />;
}

const styles = StyleSheet.create({
  missing: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: colors.background,
  },
});
