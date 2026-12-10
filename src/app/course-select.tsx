import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { tr, trPlural } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { CourseBadge } from "@/components/CourseBadge";
import { Mascot } from "@/components/illustrations/Mascot";
import { colors, fonts, radius, sticker } from "@/constants/theme";
import { AVAILABLE_COURSES, canAccessCourse, CATALOG, CATEGORY_LABELS, getCourseLessons, UPCOMING_COURSES } from "@/data";
import { recommendedCourse } from "@/data/itTest";
import { PYTHON_FIRST } from "@/data/roadmap";
import { getPlan, SUBSCRIPTIONS_ENABLED } from "@/data/plans";
import { useKeyboardVisible } from "@/lib/useKeyboardVisible";
import { useCourseStore } from "@/store/courseStore";
import { courseOpen, useFullAccess } from "@/lib/access";
import { usePlan } from "@/store/familyStore";
import { useProfileStore } from "@/store/profileStore";
import { Course, CourseCategory, CourseId } from "@/types/learning";

type Filter = "all" | CourseCategory;

const FILTERS: Filter[] = ["all", "code", "ai", "design"];

function PlanTag({ course, open }: { course: Course; open: boolean }) {
  // Without subscriptions only the free trial locks courses (src/lib/access.ts).
  if (!SUBSCRIPTIONS_ENABLED) {
    return open ? null : (
      <View style={[styles.planTag, styles.planTagLocked]}>
        <Ionicons name="lock-closed" size={10} color={colors.primary} />
        <AppText variant="caption" weight="extrabold" color={colors.white}>
          {tr("Полный доступ")}
        </AppText>
      </View>
    );
  }
  return (
    <View style={[styles.planTag, open ? styles.planTagOpen : styles.planTagLocked]}>
      {!open && <Ionicons name="lock-closed" size={10} color={colors.primary} />}
      <AppText variant="caption" weight="extrabold" color={open ? colors.textSecondary : colors.primary}>
        {tr(getPlan(course.plan).name)}
      </AppText>
    </View>
  );
}

function PythonFirst({ onPick, picked }: { onPick: () => void; picked: boolean }) {
  return (
    <View style={styles.pyCard}>
      <View style={styles.pyHead}>
        <Mascot size={56} pose="avatar" />
        <View style={styles.flexOne}>
          <AppText variant="caption" color={colors.primaryDark}>
            {tr("Совет от Sparky")}
          </AppText>
          <AppText variant="h3">{tr(PYTHON_FIRST.title)}</AppText>
        </View>
      </View>
      {PYTHON_FIRST.reasons.map((r) => (
        <View key={r.text} style={styles.pyRow}>
          <Ionicons name={r.icon} size={18} color={colors.primaryDark} />
          <AppText variant="bodySm" style={styles.flexOne}>
            {tr(r.text)}
          </AppText>
        </View>
      ))}
      <Button title={picked ? tr("Python выбран ✓") : tr("Выбрать Python")} size="sm" variant={picked ? "secondary" : "primary"} onPress={onPick} />
    </View>
  );
}

export default function CourseSelectScreen() {
  const current = useCourseStore((s) => s.selectedCourse);
  const setSelectedCourse = useCourseStore((s) => s.setSelectedCourse);
  const plan = usePlan();
  const full = useFullAccess();
  const isOpen = (course: Course) => canAccessCourse(course, plan) && courseOpen(course.id, full);
  const archetype = useProfileStore((s) => s.archetype);
  const recommended = archetype ? recommendedCourse(archetype, plan)?.id : undefined;
  // Новичкам советуем начать с Python (почему — в PYTHON_FIRST)
  const [selected, setSelected] = useState<CourseId>(current ?? "python");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  // While typing a search the footer button hides, so the list keeps room for the results
  const typing = useKeyboardVisible();

  const matches = (course: Course) =>
    (filter === "all" || course.category === filter) &&
    `${course.name} ${course.description}`.toLowerCase().includes(search.trim().toLowerCase());
  const available = AVAILABLE_COURSES.filter(matches);
  const upcoming = UPCOMING_COURSES.filter(matches);
  const selectedCourse = AVAILABLE_COURSES.find((c) => c.id === selected);
  const selectedOpen = selectedCourse ? isOpen(selectedCourse) : false;

  const confirm = () => {
    setSelectedCourse(selected);
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        {current && router.canGoBack() ? (
          <Pressable
            onPress={() => router.back()}
            hitSlop={6}
            style={({ pressed }) => [styles.back, styles.backSticker, pressed && styles.backPressed]}
            accessibilityRole="button"
            accessibilityLabel={tr("Назад")}
          >
            <Ionicons name="chevron-back" size={22} color={colors.ink} />
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
        <View style={styles.headerTitle}>
          <AppText variant="h2" align="center">
            {tr("Выбери курс")}
          </AppText>
          <AppText variant="caption" align="center">
            {CATALOG.length} {trPlural(CATALOG.length, ["программа", "программы", "программ"])}: {tr("программирование, ИИ и дизайн")}
          </AppText>
        </View>
        <View style={styles.back} />
      </View>

      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={tr("Найти курс")}
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          selectionColor={colors.primary}
          autoCorrect={false}
          accessibilityLabel={tr("Найти курс")}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersBar} contentContainerStyle={styles.filters}>
        {FILTERS.map((id) => ({ id, label: id === "all" ? tr("Все") : tr(CATEGORY_LABELS[id]) })).map((f) => (
          <Pressable
            key={f.id}
            onPress={() => setFilter(f.id)}
            hitSlop={4}
            style={[styles.filter, filter === f.id && styles.filterActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === f.id }}
          >
            <AppText variant="bodySm" weight="extrabold" color={filter === f.id ? colors.ink : colors.textSecondary}>
              {f.label}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {!search && filter === "all" && <PythonFirst onPick={() => setSelected("python")} picked={selected === "python"} />}
        {available.length > 0 && (
          <AppText variant="h3" style={styles.section}>
            {tr("Уже можно учиться")}
          </AppText>
        )}
        {available.map((course) => {
          const isSelected = course.id === selected;
          const open = isOpen(course);
          const lessons = getCourseLessons(course.id).length;
          return (
            <Pressable
              key={course.id}
              onPress={() => setSelected(course.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              testID={`course-${course.id}`}
              style={({ pressed }) => [styles.item, isSelected && styles.itemSelected, pressed && styles.pressed]}
            >
              <CourseBadge course={course} size={48} />
              <View style={styles.itemText}>
                <AppText variant="h4" weight="bold" numberOfLines={1}>
                  {course.name}
                </AppText>
                <AppText variant="bodySm" color={colors.textSecondary} numberOfLines={1}>
                  {tr(course.age)}, {lessons} {trPlural(lessons, ["урок", "урока", "уроков"])}
                </AppText>
                <View style={styles.tagRow}>
                  <PlanTag course={course} open={open} />
                  {course.id === recommended && (
                    <View style={styles.forYou}>
                      <AppText variant="caption" weight="extrabold" color={colors.onPrimary}>
                        {tr("Тебе подходит")}
                      </AppText>
                    </View>
                  )}
                </View>
              </View>
              {isSelected ? (
                <View style={styles.check}>
                  <Ionicons name="checkmark-sharp" size={17} color={colors.onPrimary} />
                </View>
              ) : (
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              )}
            </Pressable>
          );
        })}

        {upcoming.length > 0 && (
          <>
            <AppText variant="h3" style={styles.section}>
              {tr("Скоро в каталоге")}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {tr("Полный каталог из {n} программ откроется во II квартале 2027 года.", { n: CATALOG.length })}
            </AppText>
          </>
        )}
        {upcoming.map((course) => (
          <View key={course.id} style={[styles.item, styles.itemDisabled]}>
            <CourseBadge course={course} size={48} />
            <View style={styles.itemText}>
              <AppText variant="h4" weight="bold" color={colors.textSecondary} numberOfLines={1}>
                {course.name}
              </AppText>
              <AppText variant="bodySm" color={colors.textMuted} numberOfLines={1}>
                {course.description}
              </AppText>
              <PlanTag course={course} open={isOpen(course)} />
            </View>
            <View style={styles.soon}>
              <AppText variant="caption" weight="bold" color={colors.primaryDark}>
                {tr("Скоро")}
              </AppText>
            </View>
          </View>
        ))}

        {available.length === 0 && upcoming.length === 0 && (
          <View style={styles.empty}>
            <Mascot size={110} pose="think" />
            <AppText variant="h4" align="center">
              {tr("Такого курса нет")}
            </AppText>
            <AppText variant="bodySm" align="center" color={colors.textSecondary}>
              {tr("Попробуй другое слово или выбери раздел «Все».")}
            </AppText>
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, typing && styles.hidden]}>
        {selectedOpen || !selectedCourse ? (
          <Button title={tr("Продолжить")} onPress={confirm} testID="course-confirm" />
        ) : (
          <>
            {SUBSCRIPTIONS_ENABLED ? (
              <Button title={tr("Смотреть тарифы")} icon="lock-open-outline" onPress={() => router.push("/plans")} testID="course-plans" />
            ) : (
              <Button title={tr("Открыть полный доступ")} icon="lock-open-outline" onPress={() => router.push("/unlock")} testID="course-unlock" />
            )}
            <Pressable onPress={confirm} style={styles.anyway} hitSlop={6}>
              <AppText variant="bodySm" weight="bold" color={colors.textSecondary}>
                {tr("Выбрать и посмотреть уроки")}
              </AppText>
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pyCard: {
    gap: 10,
    padding: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryTint,
    marginBottom: 4,
    ...sticker(4),
  },
  pyHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  flexOne: {
    flex: 1,
  },
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  backSticker: {
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    ...sticker(3),
  },
  backPressed: {
    transform: [{ translateY: 2 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  headerTitle: {
    flex: 1,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 16,
    minHeight: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
    padding: 0,
    outlineStyle: "none",
  } as object,
  filtersBar: {
    flexGrow: 0,
    flexShrink: 0,
    height: 60,
  },
  filters: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  filter: {
    minHeight: 36,
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  filterActive: {
    backgroundColor: colors.primary,
    borderColor: colors.ink,
    boxShadow: `0px 2px 0px ${colors.ink}`,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 10,
  },
  section: {
    marginTop: 12,
    marginBottom: 2,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.white,
    boxShadow: `0px 3px 0px ${colors.border}`,
  },
  itemSelected: {
    borderColor: colors.ink,
    backgroundColor: colors.primaryTint,
    boxShadow: `0px 4px 0px ${colors.ink}`,
  },
  itemDisabled: {
    backgroundColor: colors.surface,
  },
  pressed: {
    transform: [{ translateY: 2 }],
  },
  itemText: {
    flex: 1,
    gap: 2,
  },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  forYou: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    paddingHorizontal: 8,
    paddingVertical: 1,
    marginTop: 2,
  },
  planTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
    marginTop: 2,
  },
  planTagOpen: {
    backgroundColor: colors.surface,
  },
  planTagLocked: {
    backgroundColor: colors.dark,
  },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  soon: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  empty: {
    marginTop: 24,
    alignItems: "center",
    gap: 6,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 8,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    backgroundColor: colors.paper,
  },
  hidden: {
    display: "none",
  },
  anyway: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
  },
});
