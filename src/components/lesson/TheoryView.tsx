import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { CodeBlock } from "@/components/CodeBlock";
import { RichText } from "@/components/RichText";
import { colors, radius } from "@/constants/theme";
import { CodeLang, TheoryStep } from "@/types/learning";
import { useLessonText } from "@/lib/lessonText";

export function TheoryView({ step, lang }: { step: TheoryStep; lang: CodeLang }) {
  const t = useLessonText();
  return (
    <View style={styles.container}>
      <View style={styles.kicker}>
        <Ionicons name="book" size={14} color={colors.primaryDark} />
        <AppText variant="caption" weight="extrabold" color={colors.primaryDark}>
          {t.newTopic}
        </AppText>
      </View>
      <AppText variant="h2">{step.title}</AppText>
      <RichText text={step.text} size="bodyLg" />
      {step.code && <CodeBlock code={step.code} lang={step.lang ?? lang} />}
      {step.tip && (
        <View style={styles.tip}>
          <Ionicons name="bulb" size={20} color={colors.xp} style={styles.tipIcon} />
          <AppText variant="body" color={colors.text} style={styles.tipText}>
            {step.tip}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  kicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
    transform: [{ rotate: "-2deg" }],
  },
  tip: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#FFF6D6",
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1.5,
    borderColor: "#F2D77E",
    borderStyle: "dashed",
  },
  tipIcon: {
    marginTop: 1,
  },
  tipText: {
    flex: 1,
  },
});
