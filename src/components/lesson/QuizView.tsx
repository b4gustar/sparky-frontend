import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppText } from "@/components/AppText";
import { CodeBlock } from "@/components/CodeBlock";
import { colors, fonts, radius } from "@/constants/theme";
import { looksLikeCode, shuffled } from "@/lib/exercise";
import { CodeLang, QuizStep } from "@/types/learning";

type Result = "correct" | "wrong" | null;

interface QuizViewProps {
  step: QuizStep;
  lang: CodeLang;
  value: number | null;
  result: Result;
  onChange: (index: number) => void;
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function QuizView({ step, lang, value, result, onChange }: QuizViewProps) {
  // Варианты перемешиваем при показе шага: верный ответ не должен угадываться по позиции
  const [order] = useState(() => shuffled(step.options.map((_, i) => i)));
  return (
    <View style={styles.container}>
      <AppText variant="h3">{step.question}</AppText>
      {step.code && <CodeBlock code={step.code} lang={step.lang ?? lang} />}
      <View style={styles.options}>
        {order.map((i, position) => {
          const option = step.options[i];
          const selected = value === i;
          const isAnswer = i === step.answer;
          const state = result
            ? isAnswer
              ? "correct"
              : selected
                ? "wrong"
                : "idle"
            : selected
              ? "selected"
              : "idle";
          const palette = PALETTE[state];

          return (
            <Pressable
              key={i}
              onPress={() => onChange(i)}
              disabled={result !== null}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled: result !== null }}
              style={({ pressed }) => [
                styles.option,
                { borderColor: palette.border, backgroundColor: palette.bg, boxShadow: `0px ${pressed && !result ? 1 : 3}px 0px ${palette.border}` },
                pressed && !result && styles.pressed,
                result && state === "idle" && styles.dimmed,
              ]}
            >
              <View style={[styles.letter, { backgroundColor: palette.letterBg }]}>
                <Text style={[styles.letterText, { color: palette.letterFg }]}>{LETTERS[position]}</Text>
              </View>
              <Text style={[styles.optionText, looksLikeCode(option) && styles.optionMono]}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const PALETTE = {
  idle: { border: colors.border, bg: colors.white, letterBg: colors.surface, letterFg: colors.textSecondary },
  selected: { border: colors.ink, bg: colors.primaryTint, letterBg: colors.primary, letterFg: colors.onPrimary },
  correct: { border: colors.success, bg: colors.greenSoft, letterBg: colors.success, letterFg: colors.white },
  wrong: { border: colors.error, bg: colors.errorSoft, letterBg: colors.error, letterFg: colors.white },
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  options: {
    gap: 10,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 2,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  pressed: {
    transform: [{ translateY: 2 }],
  },
  dimmed: {
    opacity: 0.55,
  },
  letter: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  letterText: {
    fontFamily: fonts.displayBold,
    fontSize: 13,
  },
  optionText: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
  },
  optionMono: {
    fontFamily: fonts.mono,
    fontSize: 14,
  },
});
