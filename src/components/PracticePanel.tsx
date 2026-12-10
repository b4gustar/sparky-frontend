import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { tr, trPlural } from "@/i18n/ui";
import { colors, radius, sheet } from "@/constants/theme";
import { getCourseLessons, getStepsByKeys, getTerms } from "@/data";
import { todayRecord, useProgressStore } from "@/store/progressStore";
import { CourseId } from "@/types/learning";

import { AppText } from "./AppText";
import { Button } from "./Button";

type IconName = keyof typeof Ionicons.glyphMap;

function PracticeCard({
  icon,
  tint,
  bg,
  title,
  subtitle,
  action,
  disabled,
  onPress,
  testID,
}: {
  icon: IconName;
  tint: string;
  bg: string;
  title: string;
  subtitle: string;
  action: string;
  disabled?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <View style={styles.card}>
      <View style={[styles.cardIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={26} color={tint} />
      </View>
      <View style={styles.cardText}>
        <AppText variant="h4" weight="extrabold">
          {title}
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary}>
          {subtitle}
        </AppText>
      </View>
      <Button title={action} size="sm" onPress={onPress} disabled={disabled} testID={testID} />
    </View>
  );
}

/** Flashcards, mistakes and a quick workout for the selected course. */
export function PracticePanel({ courseId, courseName }: { courseId: CourseId; courseName: string }) {
  const completed = useProgressStore((s) => s.completedLessons);
  const mistakes = useProgressStore((s) => s.mistakes);
  const answered = useProgressStore((s) => s.answered);
  const correct = useProgressStore((s) => s.correct);
  const cardsDoneToday = useProgressStore((s) => todayRecord(s.daily).cards);

  const lessons = getCourseLessons(courseId);
  const doneLessons = lessons.filter((l) => completed[l.id]);
  const courseMistakes = getStepsByKeys(mistakes).filter((s) => s.courseId === courseId);
  const terms = getTerms(courseId);
  const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;

  const stats = [
    { label: tr("Ответов"), value: String(answered) },
    { label: tr("Точность"), value: answered > 0 ? `${accuracy}%` : "—" },
    { label: tr("Уроков"), value: `${doneLessons.length}/${lessons.length}` },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <AppText variant="h3" color={colors.primaryDark}>
              {s.value}
            </AppText>
            <AppText variant="caption">{s.label}</AppText>
          </View>
        ))}
      </View>

      <PracticeCard
        icon="layers"
        tint={colors.primaryDark}
        bg={colors.primarySoft}
        title={tr("Карточки")}
        subtitle={
          cardsDoneToday
            ? `✓ ${tr("Сегодня пройдены — можно повторить ещё раз")}`
            : `${terms.length} ${trPlural(terms.length, ["термин", "термина", "терминов"])} ${tr("по курсу «{name}»", { name: courseName })}`
        }
        action={cardsDoneToday ? tr("Повторить") : tr("Начать")}
        onPress={() => router.push("/flashcards")}
        testID="practice-cards"
      />
      <PracticeCard
        icon="bandage"
        tint={colors.error}
        bg={colors.errorSoft}
        title={tr("Работа над ошибками")}
        subtitle={
          courseMistakes.length > 0
            ? `${courseMistakes.length} ${trPlural(courseMistakes.length, ["задание ждёт", "задания ждут", "заданий ждут"])} ${tr("повторения")}`
            : tr("Ошибок нет — так держать!")
        }
        action={tr("Исправить")}
        disabled={courseMistakes.length === 0}
        onPress={() => router.push("/practice/mistakes")}
        testID="practice-mistakes"
      />
      <PracticeCard
        icon="flash"
        tint={colors.streak}
        bg={colors.streakSoft}
        title={tr("Быстрая тренировка")}
        subtitle={
          doneLessons.length > 0 ? tr("5 случайных заданий из пройденных уроков") : tr("Пройди хотя бы один урок, чтобы открыть")
        }
        action={tr("Старт")}
        disabled={doneLessons.length === 0}
        onPress={() => router.push("/practice/quick")}
        testID="practice-quick"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  stats: {
    flexDirection: "row",
    backgroundColor: colors.primaryTint,
    borderRadius: radius.xl,
    paddingVertical: 14,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: radius.xl,
    padding: 16,
    ...sheet,
  },
  cardIcon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
});
