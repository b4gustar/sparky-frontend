import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { tr, trPlural } from "@/i18n/ui";
import { colors, radius, sheet } from "@/constants/theme";
import { isExercise, Lesson } from "@/types/learning";

import { AppText } from "./AppText";
import { SparksAmount } from "./SparksAmount";

export type LessonStatus = "completed" | "current" | "locked";

interface LessonCardProps {
  lesson: Lesson;
  index: number;
  status: LessonStatus;
  accuracy?: number;
  /** Спарки for finishing the lesson (0 when already paid). */
  reward?: number;
  onPress: () => void;
}

export function LessonCard({ lesson, index, status, accuracy, reward = 0, onPress }: LessonCardProps) {
  const current = status === "current";
  const locked = status === "locked";
  const exercises = lesson.steps.filter(isExercise).length;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${tr("Урок {n}", { n: index + 1 })}: ${lesson.title}`}
      testID={`lesson-card-${lesson.id}`}
      style={({ pressed }) => [
        styles.card,
        current && styles.cardCurrent,
        locked && styles.cardLocked,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.info}>
        <View style={styles.row}>
          <AppText variant="caption" color={current ? colors.primaryDark : colors.textSecondary} weight="semibold">
            {tr("Урок {n}", { n: index + 1 })}
          </AppText>
          {current && (
            <View style={styles.badge}>
              <AppText variant="caption" weight="bold" color={colors.primaryDark}>
                {tr("Следующий")}
              </AppText>
            </View>
          )}
        </View>
        <AppText variant="h4" weight="bold" color={locked ? colors.textSecondary : colors.text} numberOfLines={1}>
          {lesson.title}
        </AppText>
        <View style={styles.row}>
          <AppText variant="caption">
            {status === "completed" && accuracy !== undefined
              ? tr("Пройден · точность {n}%", { n: Math.round(accuracy * 100) })
              : `${exercises} ${trPlural(exercises, ["задание", "задания", "заданий"])}, ${lesson.xp} XP`}
          </AppText>
          {status !== "completed" && reward > 0 && <SparksAmount value={reward} size={11} signed color={colors.primaryDark} />}
        </View>
      </View>

      {status === "completed" && (
        <View style={styles.check}>
          <Ionicons name="checkmark" size={18} color={colors.white} />
        </View>
      )}
      {current && (
        <View style={styles.thumb}>
          <Text style={styles.emoji}>{lesson.emoji}</Text>
        </View>
      )}
      {locked && <Ionicons name="lock-closed" size={20} color={colors.textMuted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: radius.lg,
    padding: 16,
    ...sheet,
  },
  cardCurrent: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primaryBorder,
    borderWidth: 2,
  },
  cardLocked: {
    backgroundColor: "#FCFAF6",
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
  info: {
    flex: 1,
    gap: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  badge: {
    backgroundColor: "rgba(255, 138, 0, 0.14)",
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
  },
  emoji: {
    fontSize: 26,
  },
});
