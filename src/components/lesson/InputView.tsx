import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { AppText } from "@/components/AppText";
import { CodeBlock } from "@/components/CodeBlock";
import { colors, fonts, radius } from "@/constants/theme";
import { CodeLang, InputStep } from "@/types/learning";
import { useLessonText } from "@/lib/lessonText";

interface InputViewProps {
  step: InputStep;
  lang: CodeLang;
  value: string | null;
  result: "correct" | "wrong" | null;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function InputView({ step, lang, value, result, onChange, onSubmit }: InputViewProps) {
  const t = useLessonText();
  const [focused, setFocused] = useState(false);
  const borderColor =
    result === "correct" ? colors.success : result === "wrong" ? colors.error : focused ? colors.primary : colors.border;

  return (
    <View style={styles.container}>
      <AppText variant="h3">{step.question}</AppText>
      {step.code && <CodeBlock code={step.code} lang={step.lang ?? lang} />}
      <View style={[styles.field, { borderColor }]}>
        <Text style={styles.prompt}>›</Text>
        <TextInput
          value={value ?? ""}
          onChangeText={onChange}
          placeholder={step.placeholder ?? t.yourAnswer}
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          editable={result === null}
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
          testID="lesson-input"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 2,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.white,
  },
  prompt: {
    fontFamily: fonts.monoBold,
    fontSize: 18,
    color: colors.primaryDark,
  },
  input: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: 16,
    color: colors.text,
    padding: 0,
    outlineStyle: "none",
  } as object,
});
