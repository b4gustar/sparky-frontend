import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInUp, ZoomIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ArtImage } from "@/components/illustrations/Art";
import { ProgressBar } from "@/components/ProgressBar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { StepMeter } from "@/components/StepMeter";
import { colors, radius } from "@/constants/theme";
import { ArchetypeId, ARCHETYPES, archetypeFor, IT_TEST, recommendedCourse } from "@/data/itTest";
import { tr } from "@/i18n/ui";
import { usePlan } from "@/store/familyStore";
import { useProfileStore } from "@/store/profileStore";

const ORDER: ArchetypeId[] = ["explorer", "builder", "creator", "analyst"];

/** «Кто ты в IT?»: 10 questions → one of 4 archetypes and a recommended program. */
export default function ItTestScreen() {
  const { first } = useLocalSearchParams<{ first?: string }>();
  const isFirst = first === "1";
  const setArchetype = useProfileStore((s) => s.setArchetype);
  const plan = usePlan();
  const [step, setStep] = useState<"intro" | "quiz" | "result">("intro");
  const [answers, setAnswers] = useState<ArchetypeId[]>([]);
  const [result, setResult] = useState<ArchetypeId | null>(null);

  const toCourses = () => router.replace("/course-select");

  const answer = (archetype: ArchetypeId) => {
    const next = [...answers, archetype];
    if (next.length < IT_TEST.length) {
      setAnswers(next);
      return;
    }
    const id = archetypeFor(next);
    setArchetype(id);
    setAnswers(next);
    setResult(id);
    setStep("result");
  };

  const header = isFirst ? (
    <View style={styles.firstHeader}>
      <StepMeter step={2} total={3} />
      {step !== "result" && (
        <Pressable onPress={toCourses} hitSlop={6} style={styles.skip} accessibilityRole="button">
          <AppText variant="bodySm" weight="bold" color={colors.textSecondary}>
            {tr("Пропустить")}
          </AppText>
        </Pressable>
      )}
    </View>
  ) : (
    <ScreenHeader title={tr("Кто ты в IT?")} fallback="/(tabs)/profile" />
  );

  if (step === "intro") {
    return (
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        {header}
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.introArt}>
            {ORDER.map((id, i) => (
              <Animated.View key={id} entering={ZoomIn.delay(i * 90).duration(300)}>
                <ArtImage id={ARCHETYPES[id].art} size={130} />
              </Animated.View>
            ))}
          </View>
          <AppText variant="h1" align="center">
            {tr("Кто ты в IT?")}
          </AppText>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {tr("10 быстрых вопросов — и Sparky скажет, кто ты: Исследователь, Конструктор, Творец или Аналитик. И подберёт курс, который тебе подойдёт.")}
          </AppText>
        </ScrollView>
        <View style={styles.actions}>
          <Button title={tr("Начать тест")} icon="chevron-forward" onPress={() => setStep("quiz")} testID="it-test-start" />
        </View>
      </SafeAreaView>
    );
  }

  if (step === "result" && result) {
    const archetype = ARCHETYPES[result];
    const course = recommendedCourse(result, plan);
    return (
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        {header}
        <ScrollView contentContainerStyle={styles.scroll}>
          <Animated.View entering={ZoomIn.duration(400)} style={styles.resultArt}>
            <ArtImage id={archetype.art} size={210} />
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(150).duration(350)} style={styles.resultText}>
            <AppText variant="caption" weight="extrabold" color={colors.primaryDark} align="center">
              {tr("Ты — {name}", { name: tr(archetype.name) })}
            </AppText>
            <AppText variant="h1" align="center">
              {tr(archetype.tagline)}
            </AppText>
            <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
              {tr(archetype.description)}
            </AppText>
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(300).duration(350)} style={styles.strengths}>
            {archetype.strengths.map((s) => (
              <View key={s} style={styles.strength}>
                <AppText variant="bodySm" weight="bold" color={colors.primaryDark}>
                  {tr(s)}
                </AppText>
              </View>
            ))}
          </Animated.View>
          {course && (
            <Animated.View entering={FadeInUp.delay(400).duration(350)} style={styles.course}>
              <AppText variant="caption" weight="extrabold" color={colors.textSecondary}>
                {tr("Тебе подойдёт")}
              </AppText>
              <AppText variant="h3">{tr(course.name)}</AppText>
              <AppText variant="bodySm" color={colors.textSecondary}>
                {tr(course.description)}
              </AppText>
            </Animated.View>
          )}
          <AppText variant="caption" align="center">
            {tr("Результат увидит родитель в своём кабинете.")}
          </AppText>
        </ScrollView>
        <View style={styles.actions}>
          <Button title={isFirst ? tr("Выбрать курс") : tr("К курсам")} icon="chevron-forward" onPress={toCourses} testID="it-test-done" />
          {!isFirst && (
            <Button
              title={tr("Пройти ещё раз")}
              variant="secondary"
              onPress={() => {
                setAnswers([]);
                setResult(null);
                setStep("quiz");
              }}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const index = answers.length;
  const question = IT_TEST[index];
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      {header}
      <View style={styles.progress}>
        <View style={styles.flex}>
          <ProgressBar progress={index / IT_TEST.length} height={10} />
        </View>
        <AppText variant="caption" weight="bold">
          {index + 1} / {IT_TEST.length}
        </AppText>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View key={index} entering={FadeIn.duration(250)} style={styles.quiz}>
          <AppText variant="h2">{tr(question.question)}</AppText>
          {question.answers.map((a) => (
            <Pressable
              key={a.text}
              onPress={() => answer(a.archetype)}
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              accessibilityRole="button"
            >
              <Text style={styles.emoji}>{a.emoji}</Text>
              <AppText variant="bodyLg" weight="semibold" style={styles.flex}>
                {tr(a.text)}
              </AppText>
            </Pressable>
          ))}
        </Animated.View>
      </ScrollView>
      {index > 0 && (
        <View style={styles.actions}>
          <Button title={tr("Назад")} variant="outline" icon="chevron-back" iconPosition="left" onPress={() => setAnswers(answers.slice(0, -1))} />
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
  flex: {
    flex: 1,
  },
  firstHeader: {
    paddingTop: 16,
    paddingHorizontal: 20,
    minHeight: 40,
    justifyContent: "center",
  },
  skip: {
    position: "absolute",
    right: 12,
    top: 8,
    minHeight: 44,
    paddingHorizontal: 8,
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 14,
  },
  introArt: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 4,
    marginBottom: 6,
  },
  progress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  quiz: {
    gap: 12,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 4px 0px ${colors.ink}`,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  optionPressed: {
    backgroundColor: colors.primarySoft,
    transform: [{ translateY: 3 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  emoji: {
    fontSize: 28,
  },
  resultArt: {
    alignItems: "center",
  },
  resultText: {
    gap: 8,
  },
  strengths: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  strength: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  course: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 4px 0px ${colors.ink}`,
    padding: 16,
    gap: 4,
  },
  actions: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
});
