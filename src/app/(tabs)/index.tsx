import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { LayoutChangeEvent, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown, useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { CourseBadge } from "@/components/CourseBadge";
import { Mascot } from "@/components/illustrations/Mascot";
import { Flame, SparkCoin } from "@/components/illustrations/Rewards";
import { NotebookGrid } from "@/components/NotebookGrid";
import { colors, fonts, radius, sticker } from "@/constants/theme";
import { getCourse, getUnitLessons, getUnits } from "@/data";
import { getCourseProjects, PROJECT_KIND_LABEL } from "@/data/projects";
import { ROADMAP } from "@/data/roadmap";
import { FREE_LESSONS, lessonOpen, useFullAccess } from "@/lib/access";
import { currentBlock, useBlocks } from "@/lib/plan";
import { playSound } from "@/lib/sound";
import { tr, trPlural } from "@/i18n/ui";
import { formatNumber, rewardFor } from "@/lib/sparks";
import { useCourseStore } from "@/store/courseStore";
import { usePlan } from "@/store/familyStore";
import { usePortfolioStore } from "@/store/portfolioStore";
import { useProfileStore } from "@/store/profileStore";
import { todayRecord, useProgressStore, visibleStreak } from "@/store/progressStore";
import { useWalletStore } from "@/store/walletStore";

// Путь ученика — первое, что он видит: маршрут, нарисованный в тетради в клетку.
// Пройденные шаги — оранжевые наклейки с галочкой, линия до них закрашена маркером;
// текущий шаг обведён карандашом, рядом кот; дальше — пунктир и закрытые шаги.

type IconName = keyof typeof Ionicons.glyphMap;
type NodeState = "done" | "current" | "locked";

interface PathStep {
  key: string;
  /** Раздел пути: id темы или "projects". */
  section: string;
  kind: "lesson" | "test" | "project";
  /** Номер урока в теме — пишем его на наклейке. */
  number?: number;
  title: string;
  subtitle: string;
  icon: IconName;
  state: NodeState;
  reward: number;
  /** Маршрут, куда ведёт «Начать». */
  href: string;
  /** Что нужно пройти раньше, — для подсказки на закрытом шаге. */
  before?: string;
  /** Не входит в бесплатный доступ (src/lib/access.ts): вместо «Начать» — «Как открыть». */
  paid?: boolean;
}

// Зигзаг: смещение каждого шага от центра, как тропинка
const OFFSETS = [0, 52, 78, 52, 0, -52, -78, -52];
const NODE = 70;
const LIP = 5;

/** Where each node sits inside the path, measured on layout (to draw the route between them). */
type Geometry = Record<string, { row?: number; y?: number; h?: number }>;

export default function PathScreen() {
  const courseId = useCourseStore((s) => s.selectedCourse);
  const completed = useProgressStore((s) => s.completedLessons);
  const tests = useProgressStore((s) => s.tests);
  const daily = useProgressStore((s) => s.daily);
  const dailyGoal = useProgressStore((s) => s.dailyGoal);
  const streak = useProgressStore((s) => visibleStreak(s.streak, s.lastActiveDate, s.streakFreezes));
  const balance = useWalletStore((s) => s.balance);
  const portfolio = usePortfolioStore((s) => s.items);
  const plan = usePlan();
  const full = useFullAccess();
  const reduceMotion = useReducedMotion();
  const weeklyHours = useProfileStore((s) => s.weeklyHours);
  const block = currentBlock(useBlocks());
  const [open, setOpen] = useState<string | null>(null);
  // Прокрутка к текущему шагу один раз при открытии: на длинном пути его не надо искать
  const scrollRef = useRef<ScrollView>(null);
  const pathY = useRef(0);
  const scrolled = useRef(false);
  // Линия маршрута: координаты шагов собираем из onLayout и обновляем раз в кадр
  const [pathWidth, setPathWidth] = useState(0);
  const [geo, setGeo] = useState<Geometry>({});
  const geoDraft = useRef<Geometry>({});
  const geoFrame = useRef<number | null>(null);

  const course = getCourse(courseId);
  if (!course) return null;

  const units = getUnits(course.id);
  const today = todayRecord(daily);
  const goalDone = Math.min(1, today.xp / dailyGoal);

  // Собираем путь: уроки темы → тест → проекты курса
  const steps: PathStep[] = [];
  const sections: { id: string; kicker: string; title: string }[] = [];
  let reachedCurrent = false;
  const push = (step: Omit<PathStep, "state">, done: boolean) => {
    const state: NodeState = done ? "done" : reachedCurrent ? "locked" : "current";
    if (!done && !reachedCurrent) reachedCurrent = true;
    steps.push({ ...step, state });
  };
  units.forEach((unit, u) => {
    const lessons = getUnitLessons(unit);
    sections.push({ id: unit.id, kicker: tr("Тема {n} из {total}", { n: u + 1, total: units.length }), title: unit.title });
    lessons.forEach((lesson, i) =>
      push(
        {
          key: lesson.id,
          section: unit.id,
          kind: "lesson",
          number: i + 1,
          title: lesson.title,
          subtitle: tr("Урок {n} из {total}", { n: i + 1, total: lessons.length }),
          icon: "star",
          reward: rewardFor("lesson", plan),
          href: `/lesson/${lesson.id}`,
          before: i > 0 ? lessons[i - 1].title : undefined,
          paid: !lessonOpen(lesson.id, full),
        },
        Boolean(completed[lesson.id]),
      ),
    );
    push(
      {
        key: `test-${unit.id}`,
        section: unit.id,
        kind: "test",
        title: tr("Тест по теме"),
        subtitle: tr("Тест: сдай на 70% и получи награду"),
        icon: "trophy",
        reward: rewardFor("test", plan),
        href: `/test/${unit.id}`,
        before: lessons[lessons.length - 1]?.title,
        paid: !full,
      },
      Boolean(tests[unit.id]?.passed),
    );
  });
  const projects = getCourseProjects(course.id);
  if (projects.length) sections.push({ id: "projects", kicker: tr("Финал курса"), title: tr("Свои проекты") });
  projects.forEach((project) =>
    push(
      {
        key: project.id,
        section: "projects",
        kind: "project",
        title: tr(project.title),
        subtitle: tr(PROJECT_KIND_LABEL[project.kind]),
        icon: project.kind === "big" ? "rocket" : "construct",
        reward: rewardFor(project.kind === "big" ? "bigProject" : "practicum", plan),
        href: `/project/${project.id}`,
        before: tr("Тест по теме «{title}»", { title: units[units.length - 1]?.title ?? "" }),
        paid: !full,
      },
      portfolio.some((item) => item.projectId === project.id),
    ),
  );
  const doneCount = steps.filter((s) => s.state === "done").length;
  const leftVars = { n: steps.length - doneCount, steps: trPlural(steps.length - doneCount, ["шаг", "шага", "шагов"]) };

  const scrollToCurrent = (rowY: number) => {
    if (scrolled.current) return;
    scrolled.current = true;
    if (rowY > 260) scrollRef.current?.scrollTo({ y: pathY.current + rowY - 220, animated: !reduceMotion });
  };

  const measure = (key: string, part: { row?: number; y?: number; h?: number }) => {
    geoDraft.current = { ...geoDraft.current, [key]: { ...geoDraft.current[key], ...part } };
    if (geoFrame.current !== null) return;
    geoFrame.current = requestAnimationFrame(() => {
      geoFrame.current = null;
      setGeo(geoDraft.current);
    });
  };

  const toggle = (key: string) => {
    playSound("pop");
    setOpen((cur) => (cur === key ? null : key));
  };

  // Отрезки маршрута между соседними шагами
  const center = (step: PathStep, i: number) => {
    const g = geo[step.key];
    if (!g || g.row === undefined || g.y === undefined || g.h === undefined) return null;
    return { x: pathWidth / 2 + offsetOf(steps, i), y: g.row + g.y + (g.h - LIP) / 2 };
  };
  const segments = pathWidth
    ? steps.slice(1).flatMap((step, k) => {
        const a = center(steps[k], k);
        const b = center(step, k + 1);
        if (!a || !b) return [];
        const dy = (b.y - a.y) / 2;
        return [{ key: step.key, d: `M ${a.x} ${a.y} C ${a.x} ${a.y + dy}, ${b.x} ${b.y - dy}, ${b.x} ${b.y}`, walked: step.state !== "locked" }];
      })
    : [];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* Верхняя полоса: курс, серия, Спарки — всё, что важно, в одну строку */}
      <View style={styles.top}>
        <Pressable
          onPress={() => router.push("/course-select")}
          style={styles.chip}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={tr("Курс {name}. Сменить курс", { name: tr(course.name) })}
        >
          <CourseBadge course={course} size={32} />
          <AppText variant="h4" numberOfLines={1} style={styles.courseName}>
            {tr(course.name)}
          </AppText>
          <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
        </Pressable>
        <View style={styles.topRight}>
          <View style={styles.chip} accessibilityLabel={tr("Серия: {n} {days} подряд", { n: streak, days: trPlural(streak, ["день", "дня", "дней"]) })}>
            <Flame size={22} muted={streak === 0} />
            <AppText style={[styles.counter, { color: streak ? colors.streak : colors.textMuted }]}>{streak}</AppText>
          </View>
          <Pressable
            onPress={() => router.navigate("/(tabs)/sparks")}
            style={styles.chip}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={tr("Баланс: {n} Спарков. Открыть кошелёк", { n: formatNumber(balance) })}
          >
            <SparkCoin size={22} />
            <AppText style={[styles.counter, { color: colors.primaryDark }]}>{formatNumber(balance)}</AppText>
          </Pressable>
        </View>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <NotebookGrid />

        {/* Цель дня — полоска-наклейка */}
        <View style={styles.goal} accessibilityLabel={tr("Цель дня: {xp} из {goal} XP", { xp: today.xp, goal: dailyGoal })}>
          <AppText variant="bodySm" weight="extrabold" style={styles.goalLabel}>
            {goalDone >= 1 ? tr("Цель дня выполнена") : tr("Цель дня")}
          </AppText>
          <View style={styles.goalTrack}>
            <View style={[styles.goalFill, { width: `${Math.max(6, goalDone * 100)}%` }]} />
          </View>
          {goalDone >= 1 ? (
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
          ) : (
            <AppText variant="caption" weight="extrabold" color={colors.textSecondary}>
              {today.xp}/{dailyGoal} XP
            </AppText>
          )}
        </View>

        {/* Бесплатный доступ: сколько открыто и как открыть всё */}
        {!full && (
          <Pressable
            onPress={() => router.push("/unlock")}
            style={({ pressed }) => [styles.plan, styles.free, pressed && styles.planPressed]}
            accessibilityRole="button"
            accessibilityLabel={tr("Открыть полный доступ")}
            testID="path-unlock"
          >
            <View style={styles.freeIcon}>
              <Ionicons name="lock-open" size={22} color={colors.onPrimary} />
            </View>
            <View style={styles.planText}>
              <AppText variant="caption" color={colors.textSecondary}>
                {tr("Бесплатно открыты {n} первых урока Python", { n: FREE_LESSONS })}
              </AppText>
              <AppText variant="bodySm" weight="extrabold" numberOfLines={2}>
                {tr("Открой все курсы, тесты и проекты")}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </Pressable>
        )}

        {/* План на год */}
        <Pressable
          onPress={() => router.push("/plan")}
          style={({ pressed }) => [styles.plan, pressed && styles.planPressed]}
          accessibilityRole="button"
          accessibilityLabel={tr("Мой план на год")}
        >
          <Mascot size={52} pose="map" style={styles.planCat} />
          <View style={styles.planText}>
            {weeklyHours ? (
              <>
                <AppText variant="caption" color={colors.textSecondary}>
                  {tr("План на год: блок {n} из {total}, {hours} ч в неделю", { n: block.index + 1, total: ROADMAP.length, hours: weeklyHours })}
                </AppText>
                <AppText variant="bodySm" weight="extrabold" numberOfLines={1}>
                  {tr(block.block.outcome)}
                </AppText>
              </>
            ) : (
              <>
                <AppText variant="bodySm" weight="extrabold">
                  {tr("Составь план на год")}
                </AppText>
                <AppText variant="caption">{tr("Что ты изучишь и что сможешь сделать")}</AppText>
              </>
            )}
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </Pressable>

        {/* Сам путь */}
        <View
          style={styles.path}
          onLayout={(e) => {
            pathY.current = e.nativeEvent.layout.y;
            setPathWidth(e.nativeEvent.layout.width);
          }}
        >
          {/* Маршрут: маркером — пройденное, карандашным пунктиром — то, что впереди */}
          <Svg width="100%" height="100%" style={[StyleSheet.absoluteFill, styles.route]}>
            {segments.map((s) =>
              s.walked ? (
                <Path key={`i${s.key}`} d={s.d} stroke={colors.ink} strokeWidth={11} strokeLinecap="round" fill="none" />
              ) : (
                <Path key={`d${s.key}`} d={s.d} stroke="#BFAF9A" strokeWidth={4} strokeLinecap="round" strokeDasharray="0.1 11" fill="none" />
              ),
            )}
            {segments
              .filter((s) => s.walked)
              .map((s) => (
                <Path key={`o${s.key}`} d={s.d} stroke={colors.primary} strokeWidth={6} strokeLinecap="round" fill="none" />
              ))}
          </Svg>

          {steps.map((step, i) => {
            const first = i === 0 || steps[i - 1].section !== step.section;
            const sectionIndex = first ? sections.findIndex((x) => x.id === step.section) : -1;
            const section = sections[sectionIndex];
            const inSection = steps.filter((x) => x.section === step.section);
            const x = offsetOf(steps, i);
            const isOpen = open === step.key;
            const catOnLeft = x > 0;
            return (
              // No layout animation on the rows: on some Android phones (Vivo) Reanimated's LinearTransition
              // left the rows below the opened card where they were, drawn over it and taking its taps.
              // The open row also goes above the next ones, so its card is always the one that gets touched.
              <View
                key={step.key}
                style={[styles.row, isOpen && styles.rowOpen]}
                onLayout={(e: LayoutChangeEvent) => {
                  measure(step.key, { row: e.nativeEvent.layout.y });
                  if (step.state === "current") scrollToCurrent(e.nativeEvent.layout.y);
                }}
              >
                {section && (
                  <SectionBanner
                    kicker={section.kicker}
                    title={section.title}
                    done={inSection.filter((x) => x.state === "done").length}
                    total={inSection.length}
                    color={course.color}
                    kickerColor={course.textColor}
                    practice={sectionIndex === 0}
                    projects={section.id === "projects"}
                  />
                )}
                <View
                  style={[styles.nodeWrap, step.state === "current" && !isOpen && styles.nodeCurrent, { transform: [{ translateX: x }] }]}
                  onLayout={(e) => measure(step.key, { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height })}
                >
                  {step.state === "current" && !isOpen && (
                    <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(300)} style={styles.bubble}>
                      <AppText variant="caption" weight="bold" color={colors.primaryDark}>
                        {step.kind === "lesson" && doneCount === 0 ? tr("Начни отсюда") : tr("Следующий шаг")}
                      </AppText>
                      <AppText variant="bodySm" weight="black" numberOfLines={1} style={styles.bubbleTitle}>
                        {step.title}
                      </AppText>
                      <View style={styles.bubbleTail} />
                    </Animated.View>
                  )}
                  <PathNode step={step} onPress={() => toggle(step.key)} />
                  {step.state !== "current" && (
                    <Pressable
                      onPress={() => toggle(step.key)}
                      style={[styles.label, x > 0 ? styles.labelLeft : styles.labelRight]}
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                    >
                      <AppText
                        variant="bodySm"
                        weight="extrabold"
                        numberOfLines={2}
                        color={step.state === "locked" ? colors.textMuted : colors.text}
                        align={x > 0 ? "right" : "left"}
                      >
                        {step.title}
                      </AppText>
                    </Pressable>
                  )}
                  {step.state === "current" && (
                    <View style={[styles.cat, { [catOnLeft ? "right" : "left"]: NODE + 22, pointerEvents: "none" }]}>
                      <Mascot size={100} pose="point" flip={catOnLeft} />
                    </View>
                  )}
                </View>
                {isOpen && <StepCard step={step} onClose={() => setOpen(null)} />}
              </View>
            );
          })}

          <View style={styles.finish}>
            <Mascot size={130} pose="diploma" />
            <AppText variant="h3" align="center">
              {doneCount === steps.length ? tr("Курс пройден!") : tr("В конце — сертификат")}
            </AppText>
            <AppText variant="bodySm" align="center" color={colors.textSecondary} style={styles.finishText}>
              {doneCount === steps.length
                ? tr("Забери сертификат в плане на год.")
                : tr("Осталось {n} {steps}: уроки, тесты и свой проект.", leftVars)}
            </AppText>
            {doneCount === steps.length && <Button title={tr("Открыть план")} size="sm" variant="secondary" onPress={() => router.push("/plan")} />}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function offsetOf(steps: PathStep[], i: number) {
  const step = steps[i];
  let pos = 0;
  for (let k = i - 1; k >= 0 && steps[k].section === step.section; k--) pos++;
  return OFFSETS[pos % OFFSETS.length];
}

function SectionBanner({
  kicker,
  title,
  done,
  total,
  color,
  kickerColor,
  practice,
  projects,
}: {
  kicker: string;
  title: string;
  done: number;
  total: number;
  color: string;
  kickerColor: string;
  practice: boolean;
  projects: boolean;
}) {
  return (
    <View style={[styles.unit, { backgroundColor: color }]}>
      <View style={styles.unitText}>
        <AppText variant="caption" weight="extrabold" color={kickerColor}>
          {kicker}
        </AppText>
        <AppText variant="h3" color={colors.white} numberOfLines={2}>
          {title}
        </AppText>
        <View style={styles.unitProgress}>
          <View style={styles.unitTrack}>
            <View style={[styles.unitFill, { width: `${(done / total) * 100}%`, backgroundColor: kickerColor }]} />
          </View>
          <AppText variant="caption" weight="extrabold" color={colors.white}>
            {done === total ? tr("Пройдено") : tr("{done} из {total}", { done, total })}
          </AppText>
        </View>
      </View>
      {projects && <Mascot size={78} pose="box" style={styles.unitCat} />}
      {practice && (
        <Pressable
          onPress={() => router.push("/practice")}
          style={({ pressed }) => [styles.unitButton, pressed && styles.unitButtonPressed]}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={tr("Практика и словарь")}
        >
          <Ionicons name="barbell" size={22} color={colors.ink} />
        </Pressable>
      )}
    </View>
  );
}

function PathNode({ step, onPress }: { step: PathStep; onPress: () => void }) {
  const locked = step.state === "locked";
  const project = step.kind === "project";
  const fill = locked ? "#F1E9DD" : project ? colors.blue : colors.primary;
  const edge = locked ? "#CDBDA8" : colors.ink;
  const glyph = locked ? "#AE9E89" : project ? colors.white : colors.ink;
  const label =
    step.state === "done"
      ? tr("{title}, пройдено", { title: step.title })
      : locked
        ? tr("{title}, закрыто", { title: step.title })
        : tr("{title}, следующий шаг", { title: step.title });
  const showNumber = step.kind === "lesson" && step.state !== "done";
  const icon: IconName = step.state === "done" ? "checkmark-sharp" : step.icon;
  return (
    <View style={step.state === "current" && styles.ring}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={8}
        testID={`path-${step.key}`}
        style={({ pressed }) => [
          styles.node,
          step.kind !== "lesson" && styles.nodeSquare,
          {
            backgroundColor: fill,
            borderColor: edge,
            boxShadow: `0px ${pressed ? 1 : LIP}px 0px ${edge}`,
            transform: [{ translateY: pressed ? LIP - 1 : 0 }],
          },
        ]}
      >
        {showNumber ? (
          <AppText style={[styles.nodeNumber, { color: glyph }]} allowFontScaling={false}>
            {step.number}
          </AppText>
        ) : (
          <Ionicons name={icon} size={30} color={glyph} />
        )}
        {(locked || step.paid) && (
          <View style={[styles.lock, step.paid && styles.lockPaid]}>
            <Ionicons name="lock-closed" size={11} color={step.paid ? colors.onPrimary : "#8E7E6A"} />
          </View>
        )}
      </Pressable>
    </View>
  );
}

function StepCard({ step, onClose }: { step: PathStep; onClose: () => void }) {
  const locked = step.state === "locked";
  return (
    <Animated.View entering={FadeIn.duration(180)} style={[styles.card, (locked || step.paid) && styles.cardLocked]}>
      <AppText variant="caption" color={colors.textSecondary}>
        {step.subtitle}
      </AppText>
      <AppText variant="h3">{step.title}</AppText>
      {step.paid ? (
        <>
          <AppText variant="body" color={colors.textSecondary}>
            {step.kind === "lesson"
              ? tr("Бесплатно открыты {n} первых урока Python. Этот урок — в полном доступе.", { n: FREE_LESSONS })
              : step.kind === "test"
                ? tr("Тесты — в полном доступе.")
                : tr("Проекты — в полном доступе.")}
          </AppText>
          <Button
            title={tr("Как открыть")}
            icon="lock-open-outline"
            onPress={() => {
              onClose();
              router.push("/unlock");
            }}
            testID={`path-unlock-${step.key}`}
          />
        </>
      ) : locked ? (
        <AppText variant="body" color={colors.textSecondary}>
          {step.before ? tr("Сначала пройди «{step}» — и этот шаг откроется.", { step: step.before }) : tr("Этот шаг откроется позже.")}
        </AppText>
      ) : (
        <>
          <View style={styles.reward}>
            <SparkCoin size={18} />
            <AppText variant="body" weight="bold" color={colors.primaryDark}>
              {step.state === "done" ? tr("Награда уже получена") : tr("+{n} Спарков", { n: formatNumber(step.reward) })}
            </AppText>
          </View>
          <Button
            title={
              step.state === "done"
                ? tr("Повторить")
                : step.kind === "lesson"
                  ? tr("Начать урок")
                  : step.kind === "test"
                    ? tr("Начать тест")
                    : tr("Открыть проект")
            }
            variant={step.state === "done" ? "secondary" : "primary"}
            onPress={() => {
              onClose();
              router.push(step.href as never);
            }}
            testID={`path-start-${step.key}`}
          />
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.paper,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
    zIndex: 2,
  },
  topRight: {
    flexDirection: "row",
    gap: 2,
  },
  chip: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    flexShrink: 1,
  },
  courseName: {
    flexShrink: 1,
    maxWidth: 120,
  },
  counter: {
    fontFamily: fonts.displayBold,
    fontSize: 15,
    lineHeight: 20,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 120,
    gap: 14,
  },
  goal: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 32,
  },
  goalLabel: {
    flexShrink: 0,
  },
  goalTrack: {
    flex: 1,
    height: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.ink,
    overflow: "hidden",
  },
  goalFill: {
    height: "100%",
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  plan: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  planPressed: {
    transform: [{ translateY: 2 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  planCat: {
    marginVertical: -6,
  },
  unitCat: {
    marginVertical: -12,
    marginRight: -6,
  },
  planText: {
    flex: 1,
    gap: 1,
  },
  path: {
    alignItems: "center",
    gap: 22,
    paddingTop: 10,
    overflow: "hidden",
  },
  route: {
    pointerEvents: "none",
  },
  unit: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.xl,
    marginTop: 12,
    marginBottom: 14,
    ...sticker(LIP),
  },
  unitText: {
    flex: 1,
    gap: 3,
  },
  unitProgress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  unitTrack: {
    flex: 1,
    maxWidth: 140,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: "rgba(0,0,0,0.22)",
    overflow: "hidden",
  },
  unitFill: {
    height: "100%",
    borderRadius: radius.pill,
  },
  unitButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    ...sticker(3),
  },
  unitButtonPressed: {
    transform: [{ translateY: 2 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  row: {
    width: "100%",
    alignItems: "center",
    gap: 14,
  },
  rowOpen: {
    zIndex: 1,
  },
  label: {
    position: "absolute",
    width: 128,
    top: 12,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  labelLeft: {
    right: NODE + 14,
  },
  labelRight: {
    left: NODE + 14,
  },
  bubbleTitle: {
    maxWidth: 196,
  },
  nodeCurrent: {
    marginTop: 62,
  },
  nodeWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    padding: 6,
    borderRadius: radius.pill,
    borderWidth: 2.5,
    borderColor: colors.ink,
    borderStyle: "dashed",
  },
  node: {
    width: NODE,
    height: NODE - 4,
    borderRadius: radius.pill,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  nodeSquare: {
    borderRadius: 22,
  },
  nodeNumber: {
    fontFamily: fonts.displayBold,
    fontSize: 26,
    lineHeight: 32,
  },
  lockPaid: {
    backgroundColor: colors.primary,
    borderColor: colors.ink,
  },
  free: {
    backgroundColor: colors.primaryTint,
  },
  freeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  lock: {
    position: "absolute",
    right: -4,
    top: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderColor: "#CDBDA8",
  },
  bubble: {
    position: "absolute",
    width: 220,
    bottom: NODE + 26,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: "center",
    zIndex: 2,
  },
  bubbleTail: {
    position: "absolute",
    bottom: -8,
    width: 14,
    height: 14,
    backgroundColor: colors.white,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.ink,
    transform: [{ rotate: "45deg" }],
  },
  cat: {
    position: "absolute",
    top: -10,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    gap: 8,
    padding: 18,
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    ...sticker(LIP),
  },
  cardLocked: {
    backgroundColor: colors.surface,
    borderColor: "#CDBDA8",
    boxShadow: "0px 4px 0px #CDBDA8",
  },
  reward: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  finish: {
    alignItems: "center",
    gap: 6,
    paddingTop: 18,
    paddingHorizontal: 24,
  },
  finishText: {
    maxWidth: 280,
  },
});
