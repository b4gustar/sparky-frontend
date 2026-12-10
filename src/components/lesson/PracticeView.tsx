import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { AppText } from "@/components/AppText";
import { CodeBlock } from "@/components/CodeBlock";
import { KitButton } from "@/components/KitButton";
import { RichText } from "@/components/RichText";
import { colors, radius } from "@/constants/theme";
import { playSound } from "@/lib/sound";
import { CodeLang, PracticeStep } from "@/types/learning";
import { useLessonText } from "@/lib/lessonText";

/**
 * «💻 На компьютере»: the lesson done for real — a checklist to tick at the computer, the code to
 * type or copy, what should appear and, often, a ready project to download and show the parents.
 */
export function PracticeView({ step, lang }: { step: PracticeStep; lang: CodeLang }) {
  const t = useLessonText();
  const [done, setDone] = useState<boolean[]>(() => step.tasks.map(() => false));
  const allDone = done.every(Boolean);

  const toggle = (i: number) => {
    // Functional update: quick taps on several tasks must not lose each other.
    setDone((prev) => prev.map((d, j) => (j === i ? !d : d)));
    if (!done[i]) playSound(done.filter(Boolean).length + 1 === done.length ? "complete" : "tap");
  };

  return (
    <View style={styles.container}>
      <View style={styles.kicker}>
        <Ionicons name="laptop" size={14} color={colors.white} />
        <AppText variant="caption" weight="extrabold" color={colors.white}>
          {t.onComputer}
        </AppText>
      </View>
      <AppText variant="h2">{step.title}</AppText>
      <RichText text={step.text} size="bodyLg" />

      <View style={styles.tasks}>
        {step.tasks.map((task, i) => (
          <Pressable
            key={task}
            onPress={() => toggle(i)}
            role="checkbox"
            aria-checked={done[i]}
            style={({ pressed }) => [styles.task, done[i] && styles.taskDone, pressed && styles.taskPressed]}
          >
            <View style={[styles.check, done[i] && styles.checkOn]}>
              {done[i] ? <Ionicons name="checkmark" size={16} color={colors.white} /> : <AppText variant="caption" weight="extrabold">{i + 1}</AppText>}
            </View>
            <View style={styles.taskText}>
              <RichText text={task} size="body" />
            </View>
          </Pressable>
        ))}
      </View>

      {step.code && <CodeBlock code={step.code} lang={step.lang ?? lang} copyable />}

      {step.result && (
        <View style={styles.result}>
          <Ionicons name="sparkles" size={20} color={colors.green} style={styles.resultIcon} />
          <View style={styles.flex}>
            <AppText variant="caption" weight="extrabold" color={colors.green}>
              {t.willAppear}
            </AppText>
            <AppText variant="body">{step.result}</AppText>
          </View>
        </View>
      )}

      {step.download && <KitButton kit={step.download} />}

      {allDone ? (
        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.cheer}>
          <AppText variant="body" weight="extrabold" align="center" color={colors.onPrimary}>
            {t.doneCheer}
          </AppText>
        </Animated.View>
      ) : (
        <AppText variant="bodySm" color={colors.textMuted} align="center">
          {t.noComputer}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  flex: {
    flex: 1,
  },
  kicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: colors.blue,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
    transform: [{ rotate: "-2deg" }],
  },
  tasks: {
    gap: 10,
  },
  task: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    minHeight: 48,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  taskDone: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  taskPressed: {
    opacity: 0.85,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  checkOn: {
    backgroundColor: colors.green,
  },
  taskText: {
    flex: 1,
    paddingTop: 2,
  },
  result: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.greenSoft,
    borderWidth: 1.5,
    borderColor: colors.green,
    borderStyle: "dashed",
  },
  resultIcon: {
    marginTop: 1,
  },
  cheer: {
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 4px 0px ${colors.ink}`,
  },
});
