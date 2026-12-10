import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { tr } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { Bolt, SparkCoin } from "@/components/illustrations/Rewards";
import { ProgressBar } from "@/components/ProgressBar";
import { codeColors, colors, fonts, radius, shadows } from "@/constants/theme";
import { getTerms } from "@/data";
import { useFullAccess } from "@/lib/access";
import { payDailyGoal } from "@/lib/dailyGoal";
import { shuffled } from "@/lib/exercise";
import { formatSparks } from "@/lib/sparks";
import { useCourseStore } from "@/store/courseStore";
import { useProgressStore } from "@/store/progressStore";

const CARDS_XP = 5;

const leave = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)"));

export default function FlashcardsScreen() {
  const courseId = useCourseStore((s) => s.selectedCourse);
  const finishCards = useProgressStore((s) => s.finishCards);
  const [terms] = useState(() => (courseId ? shuffled(getTerms(courseId)) : []));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [goalSparks, setGoalSparks] = useState(0);
  const [finished, setFinished] = useState(false);
  const rotation = useSharedValue(0);
  const full = useFullAccess();

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(rotation.value, [0, 1], [0, 180])}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(rotation.value, [0, 1], [180, 360])}deg` }],
  }));

  const flip = () => {
    rotation.set(withTiming(flipped ? 0 : 1, { duration: 320 }));
    setFlipped(!flipped);
  };

  const answer = (knowIt: boolean) => {
    if (knowIt) setKnown((k) => k + 1);
    if (index + 1 >= terms.length) {
      finishCards(CARDS_XP);
      setGoalSparks(payDailyGoal());
      setFinished(true);
      return;
    }
    rotation.set(0);
    setFlipped(false);
    setIndex((i) => i + 1);
  };

  // Flashcards are part of practice — outside the free trial (src/lib/access.ts).
  if (!full) return <Redirect href="/unlock" />;
  if (terms.length === 0) return null;

  if (finished) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <Mascot size={170} pose="cheer" />
        <AppText variant="h1" align="center" color={colors.primaryDeep}>
          {tr("Карточки пройдены!")}
        </AppText>
        <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
          {tr("Ты уверенно знаешь {known} из {total} терминов.", { known, total: terms.length })}
        </AppText>
        <View style={styles.reward}>
          <Bolt size={20} />
          <AppText weight="extrabold" color="#C98A00">
            +{CARDS_XP} XP
          </AppText>
        </View>
        {goalSparks > 0 && (
          <View style={styles.reward}>
            <SparkCoin size={20} />
            <AppText weight="extrabold" color={colors.primaryDark}>
              {tr("Цель дня: +{sparks}", { sparks: formatSparks(goalSparks) })}
            </AppText>
          </View>
        )}
        <Button title={tr("Готово")} onPress={leave} style={styles.done} testID="cards-done" />
      </SafeAreaView>
    );
  }

  const term = terms[index];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={leave} hitSlop={10} accessibilityLabel={tr("Закрыть")}>
          <Ionicons name="close" size={28} color={colors.textSecondary} />
        </Pressable>
        <View style={styles.progress}>
          <ProgressBar progress={index / terms.length} height={12} />
        </View>
        <AppText weight="bold" color={colors.textSecondary}>
          {index + 1}/{terms.length}
        </AppText>
      </View>

      <View style={styles.body}>
        <AppText variant="body" color={colors.textSecondary} align="center">
          {tr("Вспомни, что это значит, и переверни карточку")}
        </AppText>

        <Pressable onPress={flip} style={styles.cardArea} accessibilityRole="button" accessibilityHint={tr("Перевернуть карточку")}>
          <Animated.View style={[styles.card, styles.front, frontStyle]}>
            <Text style={styles.term}>{term.term}</Text>
            <View style={styles.flipHint}>
              <Ionicons name="sync" size={16} color={colors.textMuted} />
              <AppText variant="bodySm" color={colors.textMuted}>
                {tr("Нажми, чтобы перевернуть")}
              </AppText>
            </View>
          </Animated.View>
          <Animated.View style={[styles.card, styles.back, backStyle]}>
            <AppText variant="caption" weight="bold" color="rgba(21, 23, 29, 0.6)">
              {term.term}
            </AppText>
            <AppText variant="h3" color={colors.onPrimary} align="center">
              {term.meaning}
            </AppText>
            {term.example && <Text style={styles.example}>{term.example}</Text>}
          </Animated.View>
        </Pressable>
      </View>

      <View style={styles.actions}>
        {flipped ? (
          <>
            <Button title={tr("Повторю ещё")} variant="outline" onPress={() => answer(false)} style={styles.flex} />
            <Button title={tr("Знаю!")} variant="success" onPress={() => answer(true)} style={styles.flex} testID="cards-know" />
          </>
        ) : (
          <Button title={tr("Перевернуть")} onPress={flip} style={styles.flex} testID="cards-flip" />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 24,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  progress: {
    flex: 1,
  },
  body: {
    flex: 1,
    padding: 24,
    gap: 20,
    justifyContent: "center",
  },
  cardArea: {
    height: 320,
  },
  card: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.xxl,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
    backfaceVisibility: "hidden",
    ...shadows.raised,
  },
  front: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
  },
  back: {
    backgroundColor: colors.primary,
  },
  term: {
    fontFamily: fonts.monoBold,
    fontSize: 30,
    color: colors.primaryDeep,
    textAlign: "center",
  },
  flipHint: {
    position: "absolute",
    bottom: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  example: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: codeColors.plain,
    backgroundColor: codeColors.background,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    overflow: "hidden",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  reward: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.streakSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  done: {
    alignSelf: "stretch",
    marginTop: 8,
  },
});
