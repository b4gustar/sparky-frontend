import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { tr } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { CodeBlock } from "@/components/CodeBlock";
import { Mascot } from "@/components/illustrations/Mascot";
import { RichText } from "@/components/RichText";
import { ScreenHeader } from "@/components/ScreenHeader";
import { codeColors, colors, fonts, radius } from "@/constants/theme";
import { getCourse, getLesson } from "@/data";
import { useLessonBlocked } from "@/lib/access";
import { buildNotes } from "@/lib/notes";

/** «Конспект»: the lesson on one page — theory, terms and self-check questions. */
export default function LessonNotesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = getLesson(id);
  const course = getCourse(lesson?.courseId);
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  /** The child's own verdict after opening an answer: true — answered the same, false — got it wrong. */
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const blocked = useLessonBlocked(lesson?.id);

  if (lesson && blocked) return <Redirect href={`/lesson/${lesson.id}`} />;

  if (!lesson || !course) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title={tr("Конспект")} fallback="/(tabs)" />
        <AppText align="center">{tr("Конспект не найден")}</AppText>
      </SafeAreaView>
    );
  }

  const notes = buildNotes(lesson);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title={tr("Конспект")} fallback="/(tabs)" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.titleBlock}>
          <AppText variant="caption" weight="extrabold" color={colors.primaryDark}>
            {tr("Конспект урока по курсу «{name}»", { name: course.name })}
          </AppText>
          <AppText variant="h1">
            {lesson.emoji} {lesson.title}
          </AppText>
          <AppText variant="bodyLg" color={colors.textSecondary}>
            {lesson.description}
          </AppText>
        </View>

        {notes.sections.map((section, i) => (
          <View key={section.title} style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={styles.number}>
                <Text style={styles.numberText}>{i + 1}</Text>
              </View>
              <AppText variant="h3" style={styles.flex}>
                {section.title}
              </AppText>
            </View>
            <RichText text={section.text} />
            {section.code && <CodeBlock code={section.code} lang={section.lang ?? course.lang} copyable />}
            {section.tip && (
              <View style={styles.tip}>
                <AppText>💡</AppText>
                <AppText variant="bodySm" style={styles.flex}>
                  {section.tip}
                </AppText>
              </View>
            )}
          </View>
        ))}

        {notes.terms.length > 0 && (
          <View style={styles.box}>
            <AppText variant="h4" weight="extrabold">
              {tr("Запомни термины")}
            </AppText>
            {notes.terms.map((term) => (
              <View key={term.term} style={styles.term}>
                <Text style={styles.termName}>{term.term}</Text>
                <AppText variant="bodySm" style={styles.flex}>
                  {term.meaning}
                </AppText>
              </View>
            ))}
          </View>
        )}

        {notes.checks.length > 0 && (
          <View style={styles.box}>
            <AppText variant="h4" weight="extrabold">
              {tr("Проверь себя")}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {tr("Сначала ответь сам — в уме или вслух. Потом открой ответ и отметь, совпал ли он с твоим.")}
            </AppText>
            {notes.checks.map((check, i) => (
              <View key={check.question + i} style={styles.check}>
                <Pressable
                  onPress={() => setOpened((o) => ({ ...o, [i]: !o[i] }))}
                  style={styles.checkPress}
                  accessibilityLabel={opened[i] ? tr("Скрыть ответ") : tr("Показать ответ")}
                >
                  <View style={styles.checkHead}>
                    <AppText variant="body" weight="bold" style={styles.flex}>
                      {check.question}
                    </AppText>
                    <Ionicons name={opened[i] ? "eye-off-outline" : "eye-outline"} size={20} color={colors.primaryDark} />
                  </View>
                  {opened[i] ? (
                    <View style={styles.answer}>
                      <Text style={check.isCode ? styles.answerCode : styles.answerText}>{check.answer}</Text>
                      <AppText variant="bodySm" color={colors.textSecondary}>
                        {check.explanation}
                      </AppText>
                    </View>
                  ) : (
                    <AppText variant="caption">{tr("Придумал ответ? Нажми и сверь")}</AppText>
                  )}
                </Pressable>
                {opened[i] && (
                  <View style={styles.marks}>
                    <Button
                      title={tr("Ответил так же")}
                      size="sm"
                      variant={marks[i] === true ? "primary" : "outline"}
                      style={styles.flex}
                      onPress={() => setMarks((m) => ({ ...m, [i]: true }))}
                    />
                    <Button
                      title={tr("Ошибся")}
                      size="sm"
                      variant={marks[i] === false ? "primary" : "outline"}
                      style={styles.flex}
                      onPress={() => setMarks((m) => ({ ...m, [i]: false }))}
                    />
                  </View>
                )}
              </View>
            ))}
            {Object.keys(marks).length === notes.checks.length && (
              <AppText variant="body" weight="bold" color={colors.primaryDark}>
                {Object.values(marks).every(Boolean)
                  ? tr("Верно {right} из {total} — отлично! Теперь закрепи в уроке.", { right: notes.checks.length, total: notes.checks.length })
                  : tr("Верно {right} из {total}. Перечитай разделы выше — и в урок.", {
                      right: Object.values(marks).filter(Boolean).length,
                      total: notes.checks.length,
                    })}
              </AppText>
            )}
          </View>
        )}

        <View style={styles.outro}>
          <Mascot size={92} pose="notebook" />
          <AppText variant="body" color={colors.textSecondary} style={styles.flex}>
            {tr("Всё главное — на одной странице. Теперь закрепи в заданиях.")}
          </AppText>
        </View>
        <Button title={tr("Начать урок")} icon="play" onPress={() => router.replace(`/lesson/${lesson.id}/play`)} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 18,
  },
  titleBlock: {
    gap: 4,
  },
  section: {
    gap: 10,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  number: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: colors.onPrimary,
  },
  tip: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#FFF8E1",
    borderRadius: radius.md,
    padding: 12,
  },
  box: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 16,
    gap: 12,
  },
  term: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  termName: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    color: colors.primaryDark,
    minWidth: 90,
  },
  check: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 12,
    gap: 6,
  },
  checkPress: {
    gap: 6,
  },
  marks: {
    flexDirection: "row",
    gap: 8,
  },
  checkHead: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  answer: {
    gap: 4,
  },
  answerText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.success,
  },
  answerCode: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: codeColors.plain,
    backgroundColor: codeColors.background,
    borderRadius: radius.sm,
    padding: 10,
    overflow: "hidden",
  },
  outro: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 8,
  },
});
