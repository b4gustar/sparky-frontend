import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { tr } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ScreenHeader } from "@/components/ScreenHeader";
import { VideoPlayer } from "@/components/VideoPlayer";
import { colors } from "@/constants/theme";
import { getCourse, getLesson } from "@/data";
import { useLessonBlocked } from "@/lib/access";
import { buildVideo } from "@/lib/video";

export default function LessonVideoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const lesson = getLesson(id);
  const [script] = useState(() => (lesson ? buildVideo(lesson) : null));
  const course = getCourse(lesson?.courseId);
  const blocked = useLessonBlocked(lesson?.id);

  if (lesson && blocked) return <Redirect href={`/lesson/${lesson.id}`} />;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title={tr("Видеоурок")} icon="close" fallback="/(tabs)" />
      {lesson && script && course ? (
        <>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <AppText variant="h3">{lesson.title}</AppText>
            <VideoPlayer script={script} lang={course.lang} />
          </ScrollView>
          <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
            {/* Video → notes («Конспект») → tasks: the notes button there starts the lesson. */}
            <Button title={tr("К конспекту")} icon="arrow-forward" onPress={() => router.replace(`/lesson/${lesson.id}/notes`)} />
          </View>
        </>
      ) : (
        <AppText align="center" style={styles.missing}>
          {tr("Видео не найдено")}
        </AppText>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  missing: {
    marginTop: 40,
  },
});
