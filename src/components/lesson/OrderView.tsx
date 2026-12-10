import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppText } from "@/components/AppText";
import { CodeLine } from "@/components/CodeBlock";
import { codeColors, colors, fonts, radius } from "@/constants/theme";
import { shuffled } from "@/lib/exercise";
import { CodeLang, OrderStep } from "@/types/learning";
import { useLessonText } from "@/lib/lessonText";

/** A line that is just a HEX color (#FF8A00, #FFF): after the check we show the color next to it. */
function hexColor(line: string): string | null {
  const text = line.trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(text) ? text : null;
}

interface OrderViewProps {
  step: OrderStep;
  lang: CodeLang;
  value: number[] | null;
  result: "correct" | "wrong" | null;
  onChange: (value: number[]) => void;
}

export function OrderView({ step, lang, value, result, onChange }: OrderViewProps) {
  const t = useLessonText();
  const [bank] = useState(() => shuffled(step.lines.map((_, i) => i)));
  const picked = value ?? [];
  const remaining = bank.filter((i) => !picked.includes(i));
  const codeLang = step.lang ?? lang;

  return (
    <View style={styles.container}>
      <AppText variant="h3">{step.question}</AppText>

      <View
        style={[
          styles.editor,
          result === "correct" && styles.editorCorrect,
          result === "wrong" && styles.editorWrong,
        ]}
      >
        {picked.length === 0 ? (
          <Text style={styles.placeholder}>{t.orderHint}</Text>
        ) : (
          picked.map((lineIndex, position) => (
            <Pressable
              key={lineIndex}
              onPress={() => onChange(picked.filter((i) => i !== lineIndex))}
              disabled={result !== null}
              style={({ pressed }) => [styles.placed, pressed && styles.pressedLine]}
              accessibilityHint={t.removeLine}
            >
              <Text style={styles.lineNo}>{position + 1}</Text>
              <CodeLine line={step.lines[lineIndex]} lang={codeLang} />
              {result !== null && hexColor(step.lines[lineIndex]) && (
                <View style={[styles.swatch, { backgroundColor: hexColor(step.lines[lineIndex]) ?? undefined }]} accessibilityElementsHidden importantForAccessibility="no" />
              )}
            </Pressable>
          ))
        )}
      </View>

      {remaining.length > 0 && (
        <View style={styles.bank}>
          {remaining.map((lineIndex) => (
            <Pressable
              key={lineIndex}
              onPress={() => onChange([...picked, lineIndex])}
              disabled={result !== null}
              style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
              accessibilityRole="button"
            >
              <CodeLine line={step.lines[lineIndex]} lang={codeLang} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  editor: {
    minHeight: 120,
    backgroundColor: codeColors.background,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: 10,
    gap: 4,
  },
  editorCorrect: {
    borderColor: colors.success,
  },
  editorWrong: {
    borderColor: colors.error,
  },
  placeholder: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: codeColors.gutter,
    textAlign: "center",
    marginTop: 40,
    paddingHorizontal: 20,
  },
  placed: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  pressedLine: {
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  lineNo: {
    width: 20,
    marginRight: 8,
    textAlign: "right",
    fontFamily: fonts.mono,
    fontSize: 12,
    color: codeColors.gutter,
  },
  swatch: {
    width: 28,
    height: 20,
    marginLeft: "auto",
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  bank: {
    gap: 10,
  },
  chip: {
    backgroundColor: codeColors.header,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
    borderBottomWidth: 5,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  chipPressed: {
    transform: [{ translateY: 3 }],
    borderBottomWidth: 2,
  },
});
