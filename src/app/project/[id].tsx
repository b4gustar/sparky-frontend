import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { SessionCelebrations } from "@/components/celebrate/SessionCelebrations";
import { CodeBlock } from "@/components/CodeBlock";
import { CourseBadge } from "@/components/CourseBadge";
import { KitButton } from "@/components/KitButton";
import { Mascot } from "@/components/illustrations/Mascot";
import { FullAccessLock } from "@/components/FullAccessLock";
import { LockedFeature } from "@/components/LockedFeature";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SparksAmount } from "@/components/SparksAmount";
import { TextField } from "@/components/TextField";
import { colors, radius } from "@/constants/theme";
import { getCourse } from "@/data";
import { planIncludes } from "@/data/plans";
import { useFullAccess } from "@/lib/access";
import { getProject, PROJECT_KIND_LABEL, PROJECT_PLAN } from "@/data/projects";
import { formatSparks, monthlyCap, rewardFor } from "@/lib/sparks";
import { usePlan } from "@/store/familyStore";
import { usePortfolioStore } from "@/store/portfolioStore";
import { useWalletStore } from "@/store/walletStore";
import { KEYBOARD_GAP } from "@/lib/keyboard";
import { tr } from "@/i18n/ui";

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const project = getProject(id);
  const course = getCourse(project?.courseId);
  const plan = usePlan();
  const full = useFullAccess();
  const items = usePortfolioStore((s) => s.items);
  const addToPortfolio = usePortfolioStore((s) => s.add);
  const earn = useWalletStore((s) => s.earn);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [earned, setEarned] = useState<number | null>(null);

  if (!project || !course) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title={tr("Проект")} fallback="/(tabs)" />
        <AppText align="center">{tr("Проект не найден")}</AppText>
      </SafeAreaView>
    );
  }

  const available = full && planIncludes(plan, PROJECT_PLAN[project.kind]);
  const submitted = items.find((item) => item.projectId === project.id);
  const reward = rewardFor(project.kind === "big" ? "bigProject" : "practicum", plan);
  const allChecked = project.steps.every((_, i) => checked[i]);
  const canSubmit = allChecked && description.trim().length >= 10;

  const submit = () => {
    if (!canSubmit) return;
    const paid = earn({
      key: `project:${project.id}`,
      kind: "project",
      amount: reward,
      title: `${PROJECT_KIND_LABEL[project.kind]} «${project.title}»`,
      cap: monthlyCap(plan),
    });
    addToPortfolio({
      title: project.title,
      description: description.trim(),
      link: link.trim() || null,
      courseId: project.courseId,
      projectId: project.id,
      sparks: paid,
    });
    setEarned(paid);
  };

  if (earned !== null) {
    return (
      <View style={styles.flex}>
        <SafeAreaView style={[styles.safe, styles.center]}>
          <Mascot size={160} pose="cheer" />
          <AppText variant="h1" align="center" color={colors.primaryDeep}>
            {tr("Проект в портфолио!")}
          </AppText>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {earned > 0
              ? tr("+{sparks} уже на балансе. Покажи проект родителям и друзьям!", { sparks: formatSparks(earned) })
              : tr("Лимит Спарков на этот месяц собран, но проект уже в портфолио.")}
          </AppText>
          <View style={styles.actions}>
            <Button title={tr("Открыть портфолио")} onPress={() => router.replace("/portfolio")} />
            <Button title={tr("К проектам")} variant="secondary" onPress={() => router.back()} />
          </View>
        </SafeAreaView>
        <SessionCelebrations sparks={[{ label: project.kind === "big" ? tr("За большой проект") : tr("За практикум"), amount: earned }]} delay={300} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={tr(PROJECT_KIND_LABEL[project.kind])} fallback="/(tabs)" />
      <KeyboardAwareScrollView style={styles.flex} contentContainerStyle={styles.scroll} bottomOffset={KEYBOARD_GAP} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.emoji}>{project.emoji}</Text>
          <View style={styles.row}>
            <CourseBadge course={course} size={22} />
            <AppText variant="bodySm" weight="bold" color={colors.textSecondary}>
              {tr(course.name)}
            </AppText>
          </View>
          <AppText variant="h2" align="center">
            {tr(project.title)}
          </AppText>
          <AppText variant="body" align="center" color={colors.textSecondary}>
            {tr(project.summary)}
          </AppText>
          {submitted ? (
            <View style={styles.doneChip}>
              <AppText variant="bodySm" weight="bold" color={colors.success}>
                {tr("✓ Сдан — уже в портфолио")}
              </AppText>
            </View>
          ) : (
            available && <SparksAmount value={reward} signed word color={colors.primaryDark} />
          )}
        </View>

        {!full ? (
          <FullAccessLock
            title={project.kind === "big" ? tr("Большие проекты") : tr("Практикумы")}
            text={tr("Проекты — в полном доступе. Сделай свою игру или бота, положи в портфолио и получи Спарки.")}
            from={`/project/${project.id}`}
          />
        ) : !available ? (
          <LockedFeature
            plan={PROJECT_PLAN[project.kind]}
            title={project.kind === "big" ? tr("Большие проекты") : tr("Практикумы")}
            text={tr("Сделай проект, положи его в портфолио и получи +{sparks}.", { sparks: formatSparks(rewardFor(project.kind === "big" ? "bigProject" : "practicum", PROJECT_PLAN[project.kind])) })}
          />
        ) : (
          <>
            <AppText variant="h4" weight="extrabold">
              {tr("План проекта")}
            </AppText>
            <View style={styles.steps}>
              {project.steps.map((step, i) => (
                <Pressable
                  key={step}
                  onPress={() => setChecked((c) => ({ ...c, [i]: !c[i] }))}
                  style={styles.step}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: Boolean(checked[i]) }}
                >
                  <View style={[styles.box, checked[i] && styles.boxChecked]}>
                    {checked[i] && <Ionicons name="checkmark" size={16} color={colors.onPrimary} />}
                  </View>
                  <AppText variant="body" style={[styles.flex, checked[i] && styles.stepDone]}>
                    {tr(step)}
                  </AppText>
                </Pressable>
              ))}
            </View>

            {project.starter && (
              <>
                <AppText variant="h4" weight="extrabold">
                  {tr("Заготовка")}
                </AppText>
                <CodeBlock code={project.starter} lang={project.lang ?? course.lang} copyable />
              </>
            )}

            {project.download && (
              <>
                <AppText variant="h4" weight="extrabold">
                  {tr("Посмотри, как будет")}
                </AppText>
                <AppText variant="body" color={colors.textSecondary}>
                  {tr("Скачай готовый проект на компьютер, запусти и покажи родителям. А потом сделай свой — ещё круче.")}
                </AppText>
                <KitButton kit={project.download} />
              </>
            )}

            {!submitted && (
              <>
                <AppText variant="h4" weight="extrabold">
                  {tr("Сдать проект")}
                </AppText>
                <TextField
                  label={tr("Что у тебя получилось?")}
                  placeholder={tr("Расскажи о проекте в паре предложений")}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                />
                <TextField
                  label={tr("Ссылка на проект (если есть)")}
                  placeholder="https://…"
                  value={link}
                  onChangeText={setLink}
                  autoCapitalize="none"
                  keyboardType="url"
                />
                <AppText variant="caption">
                  {allChecked ? tr("Отметь, что получилось, — и сдавай!") : tr("Отметь все шаги плана, чтобы сдать проект.")}
                </AppText>
                <Button title={tr("Сдать в портфолио")} icon="cloud-upload-outline" onPress={submit} disabled={!canSubmit} />
              </>
            )}
          </>
        )}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  actions: {
    alignSelf: "stretch",
    gap: 10,
    marginTop: 12,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  hero: {
    alignItems: "center",
    gap: 8,
  },
  emoji: {
    fontSize: 56,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  doneChip: {
    backgroundColor: colors.greenSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  steps: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 6,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
  },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stepDone: {
    color: colors.textSecondary,
    textDecorationLine: "line-through",
  },
});
