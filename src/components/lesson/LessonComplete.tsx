import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tr, trPlural } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { NewAchievements, ShowParentButton } from "@/components/Gamification";
import { Mascot } from "@/components/illustrations/Mascot";
import { Bolt, Flame, SparkCoin } from "@/components/illustrations/Rewards";
import { colors, fonts, radius } from "@/constants/theme";
import { TEST_PASS_SCORE } from "@/data";
import { formatDuration } from "@/lib/date";
import { DAILY_SPARK_CAP, formatNumber, formatSparks } from "@/lib/sparks";

const CONFETTI_COLORS = [colors.primary, colors.blue, colors.green, colors.warning, colors.streak, "#FF7FA3"];

/** What happened with the Спарки reward of the session. */
export interface SparksResult {
  amount: number;
  reason: "paid" | "already" | "cap" | "daily" | "failed";
}

function ConfettiPiece({ index, width, height }: { index: number; width: number; height: number }) {
  const [piece] = useState(() => ({
    x: Math.random() * width,
    sway: 20 + Math.random() * 40,
    spin: 360 + Math.random() * 540,
    delay: Math.random() * 500,
    duration: 1800 + Math.random() * 1400,
    size: 6 + Math.random() * 6,
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  }));
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(piece.delay, withTiming(1, { duration: piece.duration, easing: Easing.out(Easing.quad) })),
    );
  }, [piece, progress]);

  const style = useAnimatedStyle(() => ({
    // Fade out while falling, so nothing lingers at the bottom of the screen.
    opacity: progress.value < 0.7 ? 1 : (1 - progress.value) / 0.3,
    transform: [
      { translateX: piece.x + Math.sin(progress.value * 6) * piece.sway },
      { translateY: -30 + progress.value * (height + 60) },
      { rotate: `${progress.value * piece.spin}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        { width: piece.size, height: piece.size * 1.6, backgroundColor: piece.color },
        style,
      ]}
    />
  );
}

function Confetti() {
  const { width, height } = useWindowDimensions();
  return (
    <View style={styles.confetti}>
      {Array.from({ length: 36 }).map((_, i) => (
        <ConfettiPiece key={i} index={i} width={width} height={height} />
      ))}
    </View>
  );
}

function Stat({ icon, label, value, tint, ink = colors.white }: { icon: React.ReactNode; label: string; value: string; tint: string; ink?: string }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statHeader, { backgroundColor: tint }]}>
        <AppText variant="caption" weight="extrabold" color={ink}>
          {label}
        </AppText>
      </View>
      <View style={styles.statBody}>
        {icon}
        <AppText variant="h3" color={colors.text}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

function SparksBanner({ sparks }: { sparks: SparksResult }) {
  if (sparks.reason === "paid") {
    return (
      <View style={styles.sparks}>
        <SparkCoin size={30} />
        <View>
          <Text style={styles.sparksValue}>+{formatSparks(sparks.amount)}</Text>
          <AppText variant="caption" weight="bold" color={colors.onPrimary}>
            {tr("уже на твоём балансе")}
          </AppText>
        </View>
      </View>
    );
  }
  const text =
    sparks.reason === "failed"
      ? tr("Сдай тест на {n}% — и получишь +{sparks}", { n: Math.round(TEST_PASS_SCORE * 100), sparks: formatSparks(sparks.amount) })
      : sparks.reason === "cap"
        ? tr("Лимит Спарков на этот месяц собран. С нового месяца — снова зарабатываешь!")
        : sparks.reason === "daily"
          ? tr("На сегодня Спарки за уроки собраны (до {n} в день). Вернись к этому уроку завтра — Спарки за него ещё ждут.", { n: formatNumber(DAILY_SPARK_CAP) })
          : tr("Спарки за это уже получены — а знания лишними не бывают.");
  return (
    <View style={styles.sparksNote}>
      <SparkCoin size={20} />
      <AppText variant="bodySm" weight="semibold" style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

interface LessonCompleteProps {
  mode: "lesson" | "practice" | "test";
  xp: number;
  accuracy: number;
  durationMs: number;
  perfect: boolean;
  passed: boolean;
  sparks: SparksResult | null;
  /** Спарки for today's XP goal, reached by this session. */
  goalSparks?: number;
  streak: number;
  onContinue: () => void;
  onRetry?: () => void;
  /** «Показать родителю»: what the parent will see in the cabinet. */
  shareTitle?: string;
}

export function LessonComplete({ mode, xp, accuracy, durationMs, perfect, passed, sparks, goalSparks = 0, streak, onContinue, onRetry, shareTitle }: LessonCompleteProps) {
  const insets = useSafeAreaInsets();
  const percent = Math.round(accuracy * 100);
  const title =
    mode === "test"
      ? passed
        ? tr("Тест сдан!")
        : tr("Почти получилось!")
      : perfect
        ? tr("Идеально!")
        : mode === "lesson"
          ? tr("Урок пройден!")
          : tr("Тренировка завершена!");
  const subtitle =
    mode === "test"
      ? passed
        ? tr("Правильных ответов: {n}%. Тема засчитана!", { n: percent })
        : tr("Нужно {need}% правильных, у тебя {n}%. Повтори уроки — и в бой!", { need: Math.round(TEST_PASS_SCORE * 100), n: percent })
      : perfect
        ? tr("Ни одной ошибки — ты настоящий программист! +5 XP бонус")
        : tr("Отличная работа! Ошибки попадут в «Работу над ошибками».");

  return (
    <View style={styles.container}>
      {passed && <Confetti />}
      <View style={styles.content}>
        <Animated.View entering={ZoomIn.duration(400)}>
          <Mascot size={170} pose={!passed ? "support" : perfect ? "cheer" : "wow"} />
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(150).duration(350)} style={styles.texts}>
          <AppText variant="h1" align="center" color={passed ? colors.primaryDeep : colors.text}>
            {title}
          </AppText>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {subtitle}
          </AppText>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(300).duration(350)} style={styles.stats}>
          <Stat icon={<Bolt size={20} />} label={tr("Опыт")} value={`+${xp}`} tint={colors.warning} ink={colors.onPrimary} />
          <Stat
            icon={<Ionicons name="locate" size={20} color={colors.success} />}
            label={tr("Точность")}
            value={`${Math.round(accuracy * 100)}%`}
            tint={colors.success}
            ink={colors.ink}
          />
          <Stat
            icon={<Ionicons name="time" size={20} color={colors.blue} />}
            label={tr("Время")}
            value={formatDuration(durationMs)}
            tint={colors.blue}
          />
        </Animated.View>

        {sparks && (
          <Animated.View entering={FadeInUp.delay(400).duration(350)} style={styles.sparksWrap}>
            <SparksBanner sparks={sparks} />
          </Animated.View>
        )}

        {goalSparks > 0 && (
          <Animated.View entering={FadeInUp.delay(450).duration(350)} style={[styles.sparksWrap, styles.sparksNote]}>
            <Text style={styles.goalEmoji}>🎯</Text>
            <AppText variant="bodySm" weight="bold" style={styles.flex}>
              {tr("Цель дня выполнена: +{sparks}", { sparks: formatSparks(goalSparks) })}
            </AppText>
          </Animated.View>
        )}

        <Animated.View entering={FadeInUp.delay(500).duration(350)} style={styles.sparksWrap}>
          <NewAchievements xpGained={xp} />
        </Animated.View>

        {streak > 0 && (
          <Animated.View entering={FadeInUp.delay(450).duration(350)} style={styles.streak}>
            <Flame size={22} />
            <AppText weight="bold" color={colors.streak}>
              {tr("Серия: {n} {days} подряд", { n: streak, days: trPlural(streak, ["день", "дня", "дней"]) })}
            </AppText>
          </Animated.View>
        )}
      </View>

      <View style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
        <Button title={tr("Продолжить")} onPress={onContinue} testID="lesson-finish" />
        {shareTitle && <ShowParentButton title={shareTitle} emoji={mode === "test" ? "🎯" : "📚"} />}
        {onRetry && <Button title={mode === "test" && !passed ? tr("Попробовать снова") : tr("Пройти ещё раз")} variant="secondary" onPress={onRetry} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flex: {
    flex: 1,
  },
  sparksWrap: {
    alignSelf: "stretch",
  },
  sparks: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 4px 0px ${colors.ink}`,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  sparksValue: {
    fontFamily: fonts.displayBold,
    fontSize: 22,
    lineHeight: 27,
    color: colors.onPrimary,
  },
  goalEmoji: {
    fontSize: 20,
  },
  sparksNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    borderStyle: "dashed",
    padding: 12,
  },
  confetti: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    pointerEvents: "none",
  },
  piece: {
    position: "absolute",
    top: 0,
    left: 0,
    borderRadius: 2,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 18,
  },
  texts: {
    gap: 8,
    alignItems: "center",
  },
  stats: {
    flexDirection: "row",
    gap: 10,
    alignSelf: "stretch",
  },
  stat: {
    flex: 1,
    borderWidth: 2,
    borderRadius: radius.lg,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
    overflow: "hidden",
  },
  statHeader: {
    alignItems: "center",
    paddingVertical: 4,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
  },
  statBody: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    backgroundColor: colors.white,
  },
  streak: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.streakSoft,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  actions: {
    paddingHorizontal: 20,
    gap: 10,
  },
});
