import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { tr, trPlural } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { CourseBadge } from "@/components/CourseBadge";
import { Mascot } from "@/components/illustrations/Mascot";
import { Bolt } from "@/components/illustrations/Rewards";
import { FullAccessLock } from "@/components/FullAccessLock";
import { LockedFeature } from "@/components/LockedFeature";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SparksAmount } from "@/components/SparksAmount";
import { colors, radius, sheet, sticker } from "@/constants/theme";
import { canAccessCourse, getCourse, getCourseLessons, getLesson, getNextLesson } from "@/data";
import { FREE_LESSONS, lessonOpen, useFullAccess } from "@/lib/access";
import { rewardFor } from "@/lib/sparks";
import { buildVideo, formatClock } from "@/lib/video";
import { usePlan } from "@/store/familyStore";
import { useProgressStore } from "@/store/progressStore";
import { useWalletStore } from "@/store/walletStore";
import { isExercise } from "@/types/learning";

type IconName = keyof typeof Ionicons.glyphMap;

function Part({ icon, title, subtitle, onPress, testID }: { icon: IconName; title: string; subtitle: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.part, pressed && styles.pressed]} testID={testID}>
      <View style={styles.partIcon}>
        <Ionicons name={icon} size={22} color={colors.onPrimary} />
      </View>
      <View style={styles.flex}>
        <AppText variant="body" weight="extrabold">
          {title}
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary}>
          {subtitle}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </Pressable>
  );
}

/** Lesson page: video, notes and the exercises that pay Спарки (Урок → Тест → Спарки). */
export default function LessonOverviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const completed = useProgressStore((s) => s.completedLessons);
  const plan = usePlan();
  const full = useFullAccess();
  const rewarded = useWalletStore((s) => s.rewarded);
  const lesson = getLesson(id);
  const course = getCourse(lesson?.courseId);

  if (!lesson || !course) {
    return (
      <SafeAreaView style={styles.missing}>
        <Mascot size={120} pose="sad" />
        <AppText variant="h3">{tr("Урок не найден")}</AppText>
        <Button title={tr("К урокам")} onPress={() => router.replace("/(tabs)")} />
      </SafeAreaView>
    );
  }

  const lessons = getCourseLessons(course.id);
  const index = lessons.findIndex((l) => l.id === lesson.id);
  const done = completed[lesson.id];
  // Outside the free trial (src/lib/access.ts): the page shows what's inside, the parts are locked.
  const trial = !lessonOpen(lesson.id, full);
  const locked = !canAccessCourse(course, plan) || trial;
  const paid = Boolean(rewarded[`lesson:${lesson.id}`]);
  const reward = rewardFor("lesson", plan);
  const exercises = lesson.steps.filter(isExercise).length;
  const video = buildVideo(lesson);
  const next = done ? getNextLesson(course.id, completed) : undefined;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title={tr("Урок {n} из {total}", { n: index + 1, total: lessons.length })} fallback="/(tabs)" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.emojiCircle}>
            <Text style={styles.emoji}>{lesson.emoji}</Text>
          </View>
          <View style={styles.courseRow}>
            <CourseBadge course={course} size={22} />
            <AppText variant="bodySm" weight="bold" color={colors.textSecondary}>
              {course.name}
            </AppText>
          </View>
          <AppText variant="h1" align="center">
            {lesson.title}
          </AppText>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {lesson.description}
          </AppText>
        </View>

        <View style={styles.chips}>
          <View style={styles.chip}>
            {paid ? (
              <>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                <AppText variant="bodySm" weight="extrabold" color={colors.success}>
                  {tr("Спарки получены")}
                </AppText>
              </>
            ) : (
              <SparksAmount value={reward} size={14} signed word color={colors.primaryDark} />
            )}
          </View>
          <View style={styles.chip}>
            <Bolt size={16} />
            <AppText variant="bodySm" weight="extrabold">
              {lesson.xp} XP
            </AppText>
          </View>
          <View style={styles.chip}>
            <Ionicons name="pencil" size={14} color={colors.blue} />
            <AppText variant="bodySm" weight="extrabold">
              {exercises} {trPlural(exercises, ["задание", "задания", "заданий"])}
            </AppText>
          </View>
        </View>

        {done && (
          <View style={styles.done}>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
            <AppText variant="body" weight="bold" style={styles.flex}>
              {tr("Урок пройден, точность {n}%", { n: Math.round(done.accuracy * 100) })}
            </AppText>
          </View>
        )}

        {trial ? (
          <FullAccessLock
            title={course.id === "python" ? tr("Урок {n} — в полном доступе", { n: index + 1 }) : tr("Курс «{name}»", { name: course.name })}
            text={tr("Бесплатно открыты {n} первых урока Python. Чтобы учиться дальше, попроси родителя открыть полный доступ.", { n: FREE_LESSONS })}
            from={`/lesson/${lesson.id}`}
          />
        ) : locked ? (
          <LockedFeature
            plan={course.plan}
            title={tr("Курс «{name}»", { name: course.name })}
            text={tr("Этот курс открывается на платном тарифе. Попроси родителя — и получай Спарки за каждый урок.")}
          />
        ) : (
          <>
            <AppText variant="h3" style={styles.section}>
              {tr("Из чего состоит урок")}
            </AppText>
            <Part
              icon="play"
              title={tr("Видеоурок, {time}", { time: formatClock(video.duration) })}
              subtitle={tr("Sparky покажет и объяснит код")}
              onPress={() => router.push(`/lesson/${lesson.id}/video`)}
              testID="lesson-video"
            />
            <Part
              icon="document-text"
              title={tr("Конспект")}
              subtitle={tr("Главное из урока на одной странице")}
              onPress={() => router.push(`/lesson/${lesson.id}/notes`)}
              testID="lesson-notes"
            />
            <Part
              icon="checkmark-done"
              title={tr("Задания")}
              subtitle={`${exercises} ${trPlural(exercises, ["задание", "задания", "заданий"])} — ${tr("пройди и получи Спарки")}`}
              onPress={() => router.push(`/lesson/${lesson.id}/play`)}
            />
          </>
        )}
      </ScrollView>

      {!locked && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          {next && next.id !== lesson.id ? (
            <>
              <Button title={tr("Дальше: {title}", { title: next.title })} icon="arrow-forward" onPress={() => router.replace(`/lesson/${next.id}`)} />
              <Button title={tr("Пройти ещё раз")} variant="secondary" onPress={() => router.push(`/lesson/${lesson.id}/play`)} />
            </>
          ) : (
            <Button
              title={done ? tr("Пройти ещё раз") : tr("Начать урок")}
              icon="play"
              onPress={() => router.push(`/lesson/${lesson.id}/play`)}
              testID="lesson-start"
            />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  missing: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  hero: {
    alignItems: "center",
    gap: 8,
    paddingTop: 4,
  },
  emojiCircle: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
    transform: [{ rotate: "-5deg" }],
    ...sticker(5),
  },
  emoji: {
    fontSize: 46,
  },
  courseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  done: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.greenSoft,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: "#A7E3C1",
    padding: 12,
  },
  section: {
    marginTop: 6,
  },
  part: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: radius.lg,
    padding: 14,
    ...sheet,
  },
  pressed: {
    transform: [{ translateY: 2 }],
    boxShadow: "none",
  },
  partIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...sticker(3),
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 10,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    backgroundColor: colors.paper,
  },
});
