import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Fragment } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { tr, trPlural } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { CourseBadge } from "@/components/CourseBadge";
import { Mascot } from "@/components/illustrations/Mascot";
import { ProgressBar } from "@/components/ProgressBar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { clay, colors, lipOf, radius } from "@/constants/theme";
import { getCourse, getCourseLessons } from "@/data";
import { planFor, WEEKLY_HOURS } from "@/data/roadmap";
import { currentBlock, useBlocks } from "@/lib/plan";
import { playSound } from "@/lib/sound";
import { useCourseStore } from "@/store/courseStore";
import { useProfileStore } from "@/store/profileStore";
import { lastWeek, useProgressStore } from "@/store/progressStore";

// План на год: сколько заниматься в неделю, какие блоки впереди и что получится в конце каждого.
// Блоки разбиты на два полугодия; второе продолжает первое и заканчивается своей 3D-игрой.

export default function PlanScreen() {
  const hours = useProfileStore((s) => s.weeklyHours);
  const setHours = useProfileStore((s) => s.setWeeklyHours);
  const days = useProgressStore((s) => s.days);
  const setCourse = useCourseStore((s) => s.setSelectedCourse);
  const blocks = useBlocks();
  const now = currentBlock(blocks);
  const plan = planFor(hours ?? 2, blocks.map((b) => b.hours));
  const weekMinutes = lastWeek(days).reduce((n, d) => n + d.stat.minutes, 0);
  const goalMinutes = (hours ?? 2) * 60;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={tr("Мой план на год")} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Mascot size={96} pose="map" />
          <AppText variant="body" color={colors.textSecondary} style={styles.flex}>
            {tr("Маршрут на год: что ты изучишь, какие проекты сделаешь и где получишь сертификаты.")}
          </AppText>
        </View>
        <View style={styles.card}>
          <AppText variant="h4" weight="extrabold">
            {tr("Сколько часов в неделю будешь заниматься?")}
          </AppText>
          <View style={styles.hours}>
            {WEEKLY_HOURS.map((h) => {
              const on = (hours ?? 0) === h;
              return (
                <Pressable
                  key={h}
                  onPress={() => {
                    playSound("pop");
                    setHours(h);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={tr("{n} {word} в неделю", { n: h, word: trPlural(h, ["час", "часа", "часов"]) })}
                  style={({ pressed }) => [
                    styles.hour,
                    on && styles.hourOn,
                    { boxShadow: `0px ${pressed ? 1 : 4}px 0px ${on ? lipOf(colors.primary) : "#E3DCCF"}`, transform: [{ translateY: pressed ? 3 : 0 }] },
                  ]}
                >
                  <AppText variant="h3" weight="black" color={on ? colors.onPrimary : colors.text}>
                    {h}
                  </AppText>
                  <AppText variant="caption" weight="bold" color={on ? colors.onPrimary : colors.textSecondary}>
                    {trPlural(h, ["час", "часа", "часов"])}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          {hours ? (
            <View style={styles.facts}>
              <Fact icon="book" value={`~${plan.lessonsPerWeek}`} label={tr("{word} в неделю", { word: trPlural(plan.lessonsPerWeek, ["урок", "урока", "уроков"]) })} />
              <Fact icon="layers" value={String(plan.blocks)} label={tr("{word} за год", { word: trPlural(plan.blocks, ["блок", "блока", "блоков"]) })} />
              <Fact icon="time" value={String(plan.totalHours)} label={tr("{word} всего", { word: trPlural(plan.totalHours, ["час", "часа", "часов"]) })} />
            </View>
          ) : null}
          {hours ? (
            <AppText variant="bodySm" color={colors.textSecondary}>
              {plan.blocks === blocks.length
                ? tr("Весь план займёт ~{n} {months}. А дальше — любые курсы каталога на выбор.", { n: plan.schedule[blocks.length - 1].monthTo, months: trPlural(plan.schedule[blocks.length - 1].monthTo, ["месяц", "месяца", "месяцев"]) })
                : tr("За год успеешь {done} из {total} блоков — добавь часов, чтобы дойти до своей 3D-игры.", { done: plan.blocks, total: blocks.length })}
            </AppText>
          ) : (
            <AppText variant="bodySm" color={colors.textSecondary}>
              {tr("Выбери — и Sparky посчитает, сколько уроков в неделю и что ты успеешь сделать за год.")}
            </AppText>
          )}
        </View>

        {hours ? (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <AppText variant="h4" weight="extrabold">
                {tr("Эта неделя")}
              </AppText>
              <AppText variant="bodySm" weight="bold" color={weekMinutes >= goalMinutes ? colors.success : colors.primaryDark}>
                {tr("{done} из {goal} мин", { done: weekMinutes, goal: goalMinutes })}
              </AppText>
            </View>
            <ProgressBar progress={Math.min(1, weekMinutes / goalMinutes)} />
          </View>
        ) : null}

        {blocks.map((b) => {
          const course = getCourse(b.block.courseId);
          const lessonCount = getCourseLessons(b.block.courseId).length;
          const isNow = b === now;
          const inPlan = b.index < plan.blocks;
          const { monthFrom, monthTo } = plan.schedule[b.index];
          const startsHalf = b.index === 0 || blocks[b.index - 1].block.half !== b.block.half;
          return (
            <Fragment key={b.block.courseId}>
              {startsHalf && <HalfHeader half={b.block.half} />}
              <View style={[styles.block, isNow && styles.blockNow, !inPlan && styles.blockLater]}>
                <View style={styles.blockHead}>
                  {course && <CourseBadge course={course} size={44} />}
                  <View style={styles.flex}>
                    <AppText variant="caption" weight="extrabold" color={isNow ? colors.primaryDark : colors.textSecondary}>
                      {tr("Блок {n}", { n: b.index + 1 })}:{" "}
                      {!inPlan
                        ? tr("если добавить часов")
                        : monthFrom === monthTo
                          ? tr("месяц {n}", { n: monthFrom })
                          : tr("месяцы {from}–{to}", { from: monthFrom, to: monthTo })}
                      {isNow ? tr(", идёт сейчас") : ""}
                    </AppText>
                    <AppText variant="h4" weight="extrabold">
                      {b.name}
                    </AppText>
                    <AppText variant="caption">
                      {lessonCount} {trPlural(lessonCount, ["урок", "урока", "уроков"])}, {tr("около {n} ч", { n: Math.round(b.hours) })}
                    </AppText>
                  </View>
                  {b.certified && <Ionicons name="ribbon" size={26} color={colors.primary} />}
                </View>
                <View style={styles.outcome}>
                  <Ionicons name="trophy" size={18} color={colors.primaryDark} />
                  <AppText variant="body" weight="bold" style={styles.flex}>
                    {tr(b.block.outcome)}
                  </AppText>
                </View>
                {b.block.learns.map((l) => (
                  <View key={l} style={styles.learn}>
                    <View style={styles.dot} />
                    <AppText variant="bodySm" color={colors.textSecondary} style={styles.flex}>
                      {tr(l)}
                    </AppText>
                  </View>
                ))}
                <View style={styles.rowBetween}>
                  <AppText variant="caption" weight="bold">
                    {tr("{done} из {total} шагов", { done: b.done, total: b.total })}
                  </AppText>
                  <AppText variant="caption" weight="bold" color={colors.primaryDark}>
                    {Math.round((b.done / Math.max(1, b.total)) * 100)}%
                  </AppText>
                </View>
                <ProgressBar progress={b.done / Math.max(1, b.total)} />
                <View style={styles.blockActions}>
                  <Pressable
                    onPress={() => router.push({ pathname: "/certificate/[courseId]", params: { courseId: b.block.courseId } })}
                    style={styles.link}
                    accessibilityRole="button"
                    hitSlop={6}
                  >
                    <Ionicons name={b.certified ? "ribbon" : "lock-closed"} size={16} color={b.certified ? colors.primaryDark : colors.textMuted} />
                    <AppText variant="bodySm" weight="bold" color={b.certified ? colors.primaryDark : colors.textMuted}>
                      {b.certified ? tr("Сертификат") : tr("Сертификат в конце блока")}
                    </AppText>
                  </Pressable>
                  {isNow && (
                    <Pressable
                      onPress={() => {
                        setCourse(b.block.courseId);
                        router.navigate("/(tabs)");
                      }}
                      style={styles.link}
                      accessibilityRole="button"
                      hitSlop={6}
                    >
                      <AppText variant="bodySm" weight="extrabold" color={colors.primaryDark}>
                        {tr("Учиться")}
                      </AppText>
                      <Ionicons name="arrow-forward" size={16} color={colors.primaryDark} />
                    </Pressable>
                  )}
                </View>
              </View>
            </Fragment>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

// Called during render, so the texts follow the interface language.
const halves = () =>
  ({
    1: { title: tr("Часть 1. Python и его суперсилы"), text: tr("Игры, боты, данные, ИИ — и первое приложение. При 2 часах в неделю это первые полгода.") },
    2: { title: tr("Часть 2. Сайты и 3D-игры"), text: tr("HTML, JavaScript и защита своих проектов, а в финале — своя 3D-игра. При 2 часах в неделю — вторые полгода.") },
  }) as const;

function HalfHeader({ half }: { half: 1 | 2 }) {
  const HALVES = halves();
  return (
    <View style={styles.half}>
      <AppText variant="h3" weight="extrabold">
        {HALVES[half].title}
      </AppText>
      <AppText variant="bodySm" color={colors.textSecondary}>
        {HALVES[half].text}
      </AppText>
    </View>
  );
}

function Fact({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string }) {
  return (
    <View style={styles.fact}>
      <Ionicons name={icon} size={18} color={colors.primaryDark} />
      <AppText variant="h3" weight="black">
        {value}
      </AppText>
      <AppText variant="caption" align="center">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, paddingBottom: 48, gap: 14 },
  flex: { flex: 1 },
  half: { gap: 2, marginTop: 6 },
  card: { gap: 12, padding: 16, borderRadius: radius.xxl, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.border, ...clay.card },
  hours: { flexDirection: "row", gap: 10 },
  hour: { flex: 1, minHeight: 64, alignItems: "center", justifyContent: "center", borderRadius: radius.lg, backgroundColor: colors.surface },
  hourOn: { backgroundColor: colors.primary },
  facts: { flexDirection: "row", gap: 8 },
  fact: { flex: 1, alignItems: "center", gap: 2, padding: 10, borderRadius: radius.lg, backgroundColor: colors.primaryTint },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  block: { gap: 10, padding: 16, borderRadius: radius.xxl, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.border, ...clay.card },
  blockNow: { borderColor: colors.primaryBorder, backgroundColor: colors.primaryTint },
  blockLater: { opacity: 0.6 },
  blockHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  outcome: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  learn: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  blockActions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 },
  link: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  intro: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
});
