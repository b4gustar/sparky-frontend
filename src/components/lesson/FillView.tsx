import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppText } from "@/components/AppText";
import { BlankState, CodeBlock } from "@/components/CodeBlock";
import { colors, fonts, radius } from "@/constants/theme";
import { shuffled } from "@/lib/exercise";
import { useLessonText } from "@/lib/lessonText";
import { CodeLang, FillStep } from "@/types/learning";

interface FillViewProps {
  step: FillStep;
  lang: CodeLang;
  value: string | null;
  result: "correct" | "wrong" | null;
  onChange: (value: string | null) => void;
}

export function FillView({ step, lang, value, result, onChange }: FillViewProps) {
  const t = useLessonText();
  const [options] = useState(() => shuffled(step.options));
  const blankState: BlankState = result ?? (value ? "filled" : "empty");

  return (
    <View style={styles.container}>
      <AppText variant="h3">{step.question}</AppText>
      <CodeBlock code={step.code} lang={step.lang ?? lang} blank={{ value, state: blankState }} />
      <AppText variant="bodySm" color={colors.textSecondary}>
        {t.pickBlank}
      </AppText>
      <View style={styles.tokens}>
        {options.map((option) => {
          const selected = value === option;
          const isAnswer = option === step.answer;
          const style =
            result && isAnswer
              ? styles.correct
              : result === "wrong" && selected
                ? styles.wrong
                : selected
                  ? styles.selected
                  : null;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(selected ? null : option)}
              disabled={result !== null}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.token, style, pressed && !result && styles.pressed]}
            >
              <Text
                style={[
                  styles.tokenText,
                  selected && !result && styles.tokenTextSelected,
                  ((result && isAnswer) || (result === "wrong" && selected)) && styles.tokenTextActive,
                ]}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  tokens: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  token: {
    minWidth: 64,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.ink,
    borderBottomWidth: 5,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: colors.white,
  },
  selected: {
    borderColor: colors.ink,
    backgroundColor: colors.primary,
  },
  correct: {
    borderColor: colors.success,
    backgroundColor: colors.success,
  },
  wrong: {
    borderColor: colors.error,
    backgroundColor: colors.error,
  },
  pressed: {
    transform: [{ translateY: 2 }],
  },
  tokenText: {
    fontFamily: fonts.monoBold,
    fontSize: 15,
    color: colors.text,
  },
  tokenTextSelected: {
    color: colors.onPrimary,
  },
  tokenTextActive: {
    color: colors.white,
  },
});
