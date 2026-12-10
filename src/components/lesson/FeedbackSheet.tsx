import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { RichText } from "@/components/RichText";
import { colors, fonts, radius } from "@/constants/theme";
import { useLessonText } from "@/lib/lessonText";

interface FeedbackSheetProps {
  correct: boolean;
  title: string;
  explanation: string;
  /** Shown when the answer was wrong. */
  correctAnswer?: string;
  bottomInset: number;
  onContinue: () => void;
  onAskMentor?: () => void;
}

export function FeedbackSheet({
  correct,
  title,
  explanation,
  correctAnswer,
  bottomInset,
  onContinue,
  onAskMentor,
}: FeedbackSheetProps) {
  const t = useLessonText();
  const accent = correct ? colors.success : colors.error;

  return (
    <Animated.View
      entering={SlideInDown.duration(260)}
      style={[
        styles.sheet,
        { backgroundColor: correct ? colors.greenSoft : colors.errorSoft, paddingBottom: bottomInset + 16 },
      ]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: accent }]}>
          <Ionicons name={correct ? "checkmark-sharp" : "close-sharp"} size={22} color={colors.white} />
        </View>
        <AppText variant="h3" color={accent}>
          {title}
        </AppText>
      </View>

      {!correct && correctAnswer ? (
        <View style={styles.answer}>
          <AppText variant="caption" weight="extrabold" color={colors.error}>
            {t.rightAnswer}
          </AppText>
          <Text style={styles.answerText}>{correctAnswer}</Text>
        </View>
      ) : null}

      <RichText text={explanation} />

      <View style={styles.actions}>
        {!correct && onAskMentor && (
          <Button
            title={t.why}
            variant="outline"
            icon="sparkles"
            iconPosition="left"
            onPress={onAskMentor}
            style={styles.flex}
          />
        )}
        <Button
          title={t.next}
          variant={correct ? "success" : "danger"}
          onPress={onContinue}
          style={styles.flex}
          testID="lesson-continue"
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 2,
    borderColor: colors.ink,
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  answer: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
  },
  answerText: {
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 21,
    color: colors.text,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  flex: {
    flex: 1,
  },
});
