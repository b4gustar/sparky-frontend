import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import Animated, { FadeInRight } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { SessionCelebrations, type SparksLine } from "@/components/celebrate/SessionCelebrations";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Bolt } from "@/components/illustrations/Rewards";
import { ProgressBar } from "@/components/ProgressBar";
import { colors, radius } from "@/constants/theme";
import { canAccessCourse, getCourse, getLesson, getUnit, TEST_PASS_SCORE } from "@/data";
import { effectivePlan } from "@/data/plans";
import { XP_REWARDS } from "@/data/ranks";
import { tr } from "@/i18n/ui";
import {
  AnswerValue,
  answerText,
  correctAnswerText,
  feedbackTitle,
  isAnswerCorrect,
  isAnswerReady,
} from "@/lib/exercise";
import { useScrollToEndWithKeyboard } from "@/lib/keyboard";
import { buildMistakeFallback, buildMistakePrompt } from "@/lib/mentor";
import { reportProgress } from "@/lib/family";
import { playSound, vibrate } from "@/lib/sound";
import { payDailyGoal } from "@/lib/dailyGoal";
import { DAILY_SPARK_CAP, monthlyCap, rewardFor } from "@/lib/sparks";
import { familyPlan, useFamilyStore } from "@/store/familyStore";
import { useProgressStore, visibleStreak } from "@/store/progressStore";
import { earnedThisMonth, useWalletStore } from "@/store/walletStore";
import { SessionStep } from "@/types/learning";
import { useLessonText } from "@/lib/lessonText";

import { FeedbackSheet } from "./FeedbackSheet";
import { FillView } from "./FillView";
import { InputView } from "./InputView";
import { LessonComplete, SparksResult } from "./LessonComplete";
import { OrderView } from "./OrderView";
import { PracticeView } from "./PracticeView";
import { QuizView } from "./QuizView";
import { TheoryView } from "./TheoryView";

const PERFECT_BONUS = XP_REWARDS.perfectBonus;
const MAX_RETRIES = 2;

interface LessonPlayerProps {
  steps: SessionStep[];
  /** "test" takes every question once (no retries) and passes at 70%. */
  mode: "lesson" | "practice" | "test";
  baseXp: number;
  lessonId?: string;
  unitId?: string;
  onExit: () => void;
}

interface Summary {
  xp: number;
  accuracy: number;
  durationMs: number;
  perfect: boolean;
  passed: boolean;
  sparks: SparksResult | null;
  /** Спарки for today's XP goal, reached by this session. */
  goal: number;
}

/** Pays Спарки for a finished lesson (more without mistakes) or a passed test, once per lesson/unit. */
function payReward(
  mode: LessonPlayerProps["mode"],
  lessonId: string | undefined,
  unitId: string | undefined,
  passed: boolean,
  perfect: boolean,
): SparksResult | null {
  const plan = effectivePlan(familyPlan(useFamilyStore.getState()));
  const wallet = useWalletStore.getState();
  const cap = monthlyCap(plan);

  if (mode === "lesson" && lessonId) {
    const lesson = getLesson(lessonId);
    const course = getCourse(lesson?.courseId);
    if (!lesson || !course || !canAccessCourse(course, plan)) return null;
    const key = `lesson:${lesson.id}`;
    if (wallet.rewarded[key]) return { amount: 0, reason: "already" };
    const reward = rewardFor("lesson", plan) + (perfect ? rewardFor("perfectLesson", plan) : 0);
    const monthFull = earnedThisMonth(wallet) >= cap;
    const amount = wallet.earn({ key, kind: "lesson", amount: reward, title: `Урок «${lesson.title}»`, cap, dailyCap: DAILY_SPARK_CAP });
    return { amount, reason: amount > 0 ? "paid" : monthFull ? "cap" : "daily" };
  }
  if (mode === "test" && unitId) {
    const unit = getUnit(unitId);
    if (!unit) return null;
    const key = `test:${unit.id}`;
    const amount = rewardFor("test", plan);
    if (!passed) return { amount, reason: "failed" };
    if (wallet.rewarded[key]) return { amount: 0, reason: "already" };
    const paid = wallet.earn({ key, kind: "test", amount, title: `Тест «${unit.title}»`, cap });
    return { amount: paid, reason: paid > 0 ? "paid" : "cap" };
  }
  return null;
}

function haptic(correct: boolean) {
  playSound(correct ? "correct" : "wrong");
  vibrate(correct ? "success" : "error");
}

export function LessonPlayer({ steps, mode, baseXp, lessonId, unitId, onExit }: LessonPlayerProps) {
  const insets = useSafeAreaInsets();
  const finishSession = useProgressStore((s) => s.finishSession);
  const streak = useProgressStore((s) => visibleStreak(s.streak, s.lastActiveDate, s.streakFreezes));

  const [queue, setQueue] = useState(steps);
  const [position, setPosition] = useState(0);
  const [value, setValue] = useState<AnswerValue>(null);
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);
  const [answered, setAnswered] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const mistakes = useRef(new Set<string>());
  const firstTry = useRef(new Map<string, boolean>());
  const retries = useRef(new Map<string, number>());
  const scrollRef = useRef<ScrollView>(null);

  // The answer field is the last thing in a step: keep it in sight above the keyboard.
  const onScrollLayout = useScrollToEndWithKeyboard(scrollRef);

  const current = queue[position];
  const step = current.step;
  const lang = getCourse(current.courseId)?.lang ?? "text";
  const t = useLessonText();
  // Theory and «На компьютере» are read, not answered.
  const isTheory = step.type === "theory" || step.type === "practice";
  const ready = !isTheory && isAnswerReady(step, value);
  const progress = (position + (result ? 1 : 0)) / queue.length;

  const check = () => {
    if (isTheory || !isAnswerReady(step, value)) return;
    Keyboard.dismiss(); // the feedback sheet needs the room
    const ok = isAnswerCorrect(step, value);
    setResult(ok ? "correct" : "wrong");
    setAnswered((n) => n + 1);
    if (ok) setCorrectCount((n) => n + 1);
    if (!firstTry.current.has(current.key)) firstTry.current.set(current.key, ok);
    if (!ok) {
      mistakes.current.add(current.key);
      // A wrong answer comes back at the end of the session, like in Duolingo (but not in a test).
      const tries = retries.current.get(current.key) ?? 0;
      if (mode !== "test" && tries < MAX_RETRIES) {
        retries.current.set(current.key, tries + 1);
        setQueue((q) => [...q, current]);
      }
    }
    haptic(ok);
  };

  const finish = () => {
    const perfect = mistakes.current.size === 0;
    const accuracy = answered > 0 ? correctCount / answered : 1;
    const passed = mode !== "test" || accuracy >= TEST_PASS_SCORE;
    const xp = baseXp + (perfect ? PERFECT_BONUS : 0);
    const durationMs = Date.now() - startedAt;
    const fixed =
      mode !== "lesson"
        ? [...firstTry.current.entries()].filter(([, ok]) => ok).map(([key]) => key)
        : [];
    // Decide about Спарки before the lesson is marked as completed.
    const sparks = payReward(mode, lessonId, unitId, passed, perfect);
    finishSession({
      lessonId: mode === "lesson" ? lessonId : undefined,
      test: mode === "test" && unitId ? { unitId, score: accuracy, passed } : undefined,
      xp,
      answered,
      correct: correctCount,
      durationMs,
      mistakes: [...mistakes.current],
      fixed,
    });
    const goal = payDailyGoal();
    setSummary({ xp, accuracy, durationMs, perfect, passed, sparks, goal });
    if (mode === "lesson" || mode === "test") {
      const title = mode === "lesson" ? getLesson(lessonId)?.title : getUnit(unitId)?.title;
      reportProgress({ type: mode, title: title ?? "", sparks: sparks?.reason === "paid" ? sparks.amount : 0, score: accuracy, passed });
    }
    // The coin sound comes with the Спарки celebration (SessionCelebrations).
    playSound(passed ? "complete" : "wrong");
  };

  const next = () => {
    if (position + 1 < queue.length) {
      setPosition((p) => p + 1);
      setValue(null);
      setResult(null);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    } else {
      finish();
    }
  };

  const restart = () => {
    mistakes.current.clear();
    firstTry.current.clear();
    retries.current.clear();
    setQueue(steps);
    setPosition(0);
    setValue(null);
    setResult(null);
    setAnswered(0);
    setCorrectCount(0);
    setSummary(null);
    setStartedAt(Date.now());
  };

  const askMentor = () => {
    if (isTheory) return;
    const lesson = getLesson(current.lessonId);
    const prompt = buildMistakePrompt({
      lessonTitle: lesson?.title ?? "",
      question: step.question,
      code: "code" in step ? step.code : undefined,
      lang: step.lang ?? lang,
      answer: answerText(step, value),
      correct: correctAnswerText(step),
    });
    // If the free questions are used up, Sparky still answers briefly from the lesson.
    const fallback = buildMistakeFallback({ correct: correctAnswerText(step), explanation: step.explanation });
    router.push({ pathname: "/ask", params: { prompt, fallback } });
  };

  if (summary) {
    const sparksLines: SparksLine[] = [
      { label: mode === "test" ? tr("За тест") : tr("За урок"), amount: summary.sparks?.reason === "paid" ? summary.sparks.amount : 0 },
      { label: tr("Цель дня"), amount: summary.goal },
    ];
    return (
      <View style={styles.summary}>
        <SafeAreaView style={styles.safe} edges={["top"]}>
          <LessonComplete
            mode={mode}
            xp={summary.xp}
            accuracy={summary.accuracy}
            durationMs={summary.durationMs}
            perfect={summary.perfect}
            passed={summary.passed}
            sparks={summary.sparks}
            goalSparks={summary.goal}
            streak={streak}
            shareTitle={
              summary.passed
                ? mode === "lesson" && lessonId
                  ? tr("Урок «{title}» пройден", { title: getLesson(lessonId)?.title ?? "" })
                  : mode === "test" && unitId
                    ? tr("Тест «{title}» сдан на {n}%", { title: getUnit(unitId)?.title ?? "", n: Math.round(summary.accuracy * 100) })
                    : undefined
                : undefined
            }
            onContinue={onExit}
            onRetry={mode !== "practice" ? restart : undefined}
          />
        </SafeAreaView>
        {/* Full-screen moments over the summary: Спарки, a new rank, a streak milestone. */}
        <SessionCelebrations key={summary.durationMs} sparks={sparksLines} xpGained={summary.xp} streak={streak} />
      </View>
    );
  }

  const renderStep = () => {
    switch (step.type) {
      case "theory":
        return <TheoryView step={step} lang={lang} />;
      case "practice":
        return <PracticeView step={step} lang={lang} />;
      case "quiz":
        return (
          <QuizView
            step={step}
            lang={lang}
            value={typeof value === "number" ? value : null}
            result={result}
            onChange={setValue}
          />
        );
      case "fill":
        return (
          <FillView
            step={step}
            lang={lang}
            value={typeof value === "string" ? value : null}
            result={result}
            onChange={setValue}
          />
        );
      case "order":
        return (
          <OrderView
            step={step}
            lang={lang}
            value={Array.isArray(value) ? value : null}
            result={result}
            onChange={setValue}
          />
        );
      case "input":
        return (
          <InputView
            step={step}
            lang={lang}
            value={typeof value === "string" ? value : null}
            result={result}
            onChange={setValue}
            onSubmit={check}
          />
        );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => setConfirmExit(true)} hitSlop={10} accessibilityLabel={t.closeLesson}>
          <Ionicons name="close" size={28} color={colors.textSecondary} />
        </Pressable>
        <View style={styles.progress}>
          <ProgressBar progress={progress} height={12} color={colors.primary} />
        </View>
        <View style={styles.xp}>
          <Bolt size={16} />
          <AppText variant="bodySm" weight="extrabold" color={colors.streak}>
            {baseXp}
          </AppText>
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior="padding" automaticOffset>
        <ScrollView
          ref={scrollRef}
          onLayout={onScrollLayout}
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View key={position} entering={FadeInRight.duration(220)}>
            {renderStep()}
          </Animated.View>
        </ScrollView>

        {result && !isTheory ? (
          <FeedbackSheet
            correct={result === "correct"}
            title={feedbackTitle(result === "correct", `${current.key}-${position}`, t)}
            explanation={step.explanation}
            correctAnswer={result === "wrong" ? correctAnswerText(step) : undefined}
            bottomInset={insets.bottom}
            onContinue={next}
            onAskMentor={askMentor}
          />
        ) : (
          <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
            <Button
              title={step.type === "practice" ? t.next : isTheory ? t.gotIt : t.check}
              onPress={isTheory ? next : check}
              disabled={!isTheory && !ready}
              testID="lesson-primary"
            />
          </View>
        )}
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmExit}
        title={t.exitTitle}
        message={t.exitText}
        confirmLabel={t.exit}
        cancelLabel={t.stay}
        destructive
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => {
          setConfirmExit(false);
          onExit();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  summary: {
    flex: 1,
  },
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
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
    paddingBottom: 12,
  },
  progress: {
    flex: 1,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.ink,
    overflow: "hidden",
  },
  xp: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.streakSoft,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    backgroundColor: colors.paper,
  },
});
