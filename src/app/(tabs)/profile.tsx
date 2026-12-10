import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CourseBadge } from "@/components/CourseBadge";
import { MedalShelf, RankCard, UserAvatar } from "@/components/Gamification";
import { ArtImage } from "@/components/illustrations/Art";
import { Bolt, Flame, SparkCoin } from "@/components/illustrations/Rewards";
import { PlanBadge } from "@/components/PlanBadge";
import { ReminderSetting } from "@/components/ReminderSetting";
import { SoundSetting } from "@/components/SoundSetting";
import { StreakCalendar } from "@/components/StreakCalendar";
import { colors, radius, sheet } from "@/constants/theme";
import { getCourse, LESSONS } from "@/data";
import { ARCHETYPES } from "@/data/itTest";
import { LEAGUES } from "@/data/medals";
import { getPlan, isPaidPlan, SUBSCRIPTIONS_ENABLED } from "@/data/plans";
import { displayName, isClerkEnabled, useAppAuth } from "@/lib/auth";
import { flushCloudSync } from "@/lib/cloudSync";
import { LESSON_LANGS } from "@/lib/lessonLang";
import { useMedals } from "@/lib/medals";
import { formatNumber } from "@/lib/sparks";
import { formatUiDate, tr, trPlural } from "@/i18n/ui";
import { useCourseStore } from "@/store/courseStore";
import { useLessonLangStore } from "@/store/lessonLangStore";
import { useFamilyStore, usePlan } from "@/store/familyStore";
import { usePortfolioStore } from "@/store/portfolioStore";
import { useProfileStore } from "@/store/profileStore";
import { DAILY_GOALS, useProgressStore, visibleStreak } from "@/store/progressStore";
import { useWalletStore } from "@/store/walletStore";

type IconName = keyof typeof Ionicons.glyphMap;

function StatCard({ icon, value, label, first }: { icon: ReactNode; value: string; label: string; first?: boolean }) {
  return (
    <View style={[styles.stat, !first && styles.statDivider]} accessible accessibilityLabel={`${value} ${label}`}>
      <View style={styles.statIcon}>{icon}</View>
      <AppText variant="h3" numberOfLines={1} adjustsFontSizeToFit align="center">
        {value}
      </AppText>
      <AppText variant="caption" align="center" numberOfLines={2}>
        {label}
      </AppText>
    </View>
  );
}

/** Accounts made by a curator start with the school's default password: ask the student to change it. */
function DefaultPasswordBanner() {
  const { user } = useUser();
  if (user?.unsafeMetadata?.mustChangePassword !== true) return null;
  return (
    <Pressable style={styles.passwordBanner} onPress={() => router.push("/account")} accessibilityRole="button" testID="profile-default-password">
      <Ionicons name="key-outline" size={22} color={colors.error} />
      <View style={styles.flex}>
        <AppText weight="bold">{tr("Смени стандартный пароль")}</AppText>
        <AppText variant="bodySm" color={colors.textMuted}>
          {tr("Его знает школа. Придумай свой — так аккаунт будет только твоим.")}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function MenuItem({
  icon,
  title,
  subtitle,
  href,
  onPress,
  first,
  testID,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  href?: Href;
  onPress?: () => void;
  first?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.listItem, !first && styles.divider, pressed && styles.pressed]}
      onPress={onPress ?? (() => href && router.push(href))}
      testID={testID}
    >
      <View style={styles.menuIcon}>
        <Ionicons name={icon} size={19} color={colors.ink} />
      </View>
      <View style={styles.flex}>
        <AppText weight="bold">{title}</AppText>
        {subtitle && (
          <AppText variant="caption" numberOfLines={1}>
            {subtitle}
          </AppText>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

/** «Язык»: a dropdown with flags — lessons and, as it gets translated, the interface. */
function LangItem() {
  const lang = useLessonLangStore((s) => s.lang);
  const setLang = useLessonLangStore((s) => s.setLang);
  const [open, setOpen] = useState(false);
  const current = LESSON_LANGS.find((l) => l.id === lang) ?? LESSON_LANGS[0];
  return (
    <View style={styles.divider}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={({ pressed }) => [styles.listItem, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={tr("Язык: {lang}. Сменить", { lang: current.label })}
        testID="profile-lang"
      >
        <View style={styles.menuIcon}>
          <Ionicons name="language-outline" size={19} color={colors.ink} />
        </View>
        <View style={styles.flex}>
          <AppText weight="bold">{tr("Язык")}</AppText>
          <AppText variant="caption">
            {current.flag} {current.label}
          </AppText>
        </View>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.textSecondary} />
      </Pressable>
      {open && (
        <View style={styles.langList} accessibilityRole="radiogroup">
          {LESSON_LANGS.map((l) => {
            const on = lang === l.id;
            return (
              <Pressable
                key={l.id}
                onPress={() => {
                  setOpen(false);
                  if (!on) setLang(l.id);
                }}
                style={({ pressed }) => [styles.langOption, on && styles.langOptionOn, pressed && styles.pressed]}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                testID={`lang-${l.id}`}
              >
                <AppText style={styles.langFlag}>{l.flag}</AppText>
                <AppText weight="bold" style={styles.flex}>
                  {l.label}
                </AppText>
                {on && <Ionicons name="checkmark-circle" size={20} color={colors.primaryDark} />}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const { user, mode, signOut } = useAppAuth();
  const courseId = useCourseStore((s) => s.selectedCourse);
  const totalXp = useProgressStore((s) => s.totalXp);
  const streak = useProgressStore((s) => visibleStreak(s.streak, s.lastActiveDate, s.streakFreezes));
  const completed = useProgressStore((s) => s.completedLessons);
  const dailyGoal = useProgressStore((s) => s.dailyGoal);
  const setDailyGoal = useProgressStore((s) => s.setDailyGoal);
  const balance = useWalletStore((s) => s.balance);
  const archetype = useProfileStore((s) => s.archetype);
  const medals = useMedals();
  const plan = usePlan();
  const parentLinked = useFamilyStore((s) => s.parent.linked);
  const portfolio = usePortfolioStore((s) => s.items);
  const [dialog, setDialog] = useState<"signout" | null>(null);

  const course = getCourse(courseId);
  const name = displayName(user);
  const lessonsDone = Object.keys(completed).length;
  const since = user?.createdAt
    ? formatUiDate(user.createdAt, { year: true })
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.profile}>
          <Pressable onPress={() => router.push("/avatar")} accessibilityRole="button" accessibilityLabel={tr("Сменить аватар")}>
            <UserAvatar size={76} />
            <View style={styles.avatarEdit}>
              <Ionicons name="pencil" size={12} color={colors.onPrimary} />
            </View>
          </Pressable>
          <View style={styles.profileText}>
            <AppText variant="h2" numberOfLines={1}>
              {name}
            </AppText>
            {user?.email && (
              <AppText variant="bodySm" color={colors.textSecondary} numberOfLines={1}>
                {user.email}
              </AppText>
            )}
            <View style={styles.tags}>
              <PlanBadge plan={plan} />
              {(mode === "demo" || mode === "guest") && (
                <View style={styles.demo}>
                  <AppText variant="caption" weight="bold" color={colors.primaryDark}>
                    {tr("Демо-режим")}
                  </AppText>
                </View>
              )}
            </View>
            {since && (
              <AppText variant="caption" color={colors.textSecondary}>
                {tr("С нами с {date}", { date: since })}
              </AppText>
            )}
          </View>
        </View>

        <RankCard xp={totalXp} onPress={() => router.push("/ranks")} />

        <View style={styles.grid}>
          <StatCard first icon={<SparkCoin size={26} />} value={formatNumber(balance)} label={tr("Спарков")} />
          <StatCard icon={<Bolt size={26} />} value={formatNumber(totalXp)} label={tr("Всего XP")} />
          <StatCard
            icon={<Flame size={28} muted={streak === 0} />}
            value={`${streak}`}
            label={tr("{days} подряд", { days: trPlural(streak, ["день", "дня", "дней"]) })}
          />
          <StatCard
            icon={<Ionicons name="book" size={24} color={colors.primaryDark} />}
            value={`${lessonsDone}/${LESSONS.length}`}
            label={tr("уроков пройдено")}
          />
        </View>

        <AppText variant="h3" style={styles.section}>
          {tr("Серия")}
        </AppText>
        <StreakCalendar />

        <AppText variant="h3" style={styles.section}>
          {tr("Медали")}
        </AppText>
        <MedalShelf statuses={medals} />

        <View style={styles.leagues}>
          <View style={styles.leagueRow}>
            {LEAGUES.map((league) => (
              <ArtImage key={league.name} id={league.art} size={30} label={tr(league.name)} />
            ))}
          </View>
          <AppText weight="bold">{tr("Лиги — скоро")}</AppText>
          <AppText variant="caption">
            {tr("Каждую неделю — соревнование с ребятами твоего возраста: от Бронзы до Алмаза.")}
          </AppText>
        </View>

        <AppText variant="h3" style={styles.section}>
          {tr("Мой курс")}
        </AppText>
        {course && (
          <View style={styles.row}>
            <CourseBadge course={course} size={46} />
            <View style={styles.flex}>
              <AppText variant="body" weight="bold">
                {tr(course.name)}
              </AppText>
              <AppText variant="caption" numberOfLines={2}>
                {tr(course.description)}
              </AppText>
            </View>
            <Button title={tr("Сменить")} size="sm" variant="secondary" onPress={() => router.push("/course-select")} />
          </View>
        )}

        <AppText variant="h3" style={styles.section}>
          Sparky
        </AppText>
        <View style={styles.list}>
          {SUBSCRIPTIONS_ENABLED && (
            <MenuItem
              first
              icon="diamond-outline"
              title={tr("Тариф «{name}»", { name: tr(getPlan(plan).name) })}
              subtitle={isPaidPlan(plan) ? tr(getPlan(plan).tagline) : tr("До 500 Спарков в месяц, можно больше")}
              href="/plans"
              testID="profile-plans"
            />
          )}
          <MenuItem
            first={!SUBSCRIPTIONS_ENABLED}
            icon="sparkles-outline"
            title={tr("Кто ты в IT?")}
            subtitle={archetype ? tr("Ты — {name}. Пройти ещё раз", { name: tr(ARCHETYPES[archetype].name) }) : tr("Тест на 10 вопросов: узнай, что тебе подходит")}
            href="/it-test"
          />
          <MenuItem icon="paper-plane-outline" title={tr("Родители")} subtitle={parentLinked ? tr("Подключены в Telegram") : tr("Подключи маму или папу в Telegram")} href="/parent" testID="profile-parent" />
          <SoundSetting />
          <ReminderSetting />
          <LangItem />
          <MenuItem
            icon="images-outline"
            title={tr("Портфолио")}
            subtitle={`${portfolio.length} ${trPlural(portfolio.length, ["проект", "проекта", "проектов"])}`}
            href="/portfolio"
          />
          <MenuItem icon="gift-outline" title={tr("Пригласи друга")} subtitle={tr("Спарки тебе и другу")} href="/referral" />
          <MenuItem icon="information-circle-outline" title={tr("О Sparky")} subtitle={tr("Кто мы и что умеют наши выпускники")} href="/about" />
        </View>

        <AppText variant="h3" style={styles.section}>
          {tr("Цель на день")}
        </AppText>
        <View style={styles.goals}>
          {DAILY_GOALS.map((goal) => {
            const active = goal.xp === dailyGoal;
            return (
              <Pressable
                key={goal.xp}
                onPress={() => setDailyGoal(goal.xp)}
                style={[styles.goal, active && styles.goalActive]}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <AppText variant="h4" weight="black" color={colors.text}>
                  {goal.xp} XP
                </AppText>
                <AppText variant="caption" color={active ? colors.ink : colors.textSecondary}>
                  {tr(goal.label)}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <AppText variant="h3" style={styles.section}>
          {tr("Аккаунт")}
        </AppText>
        {isClerkEnabled && <DefaultPasswordBanner />}
        <View style={styles.list}>
          <MenuItem first icon="person-circle-outline" title={tr("Имя, логин и пароль")} subtitle={user?.email ?? undefined} href="/account" testID="profile-account" />
          <Pressable style={[styles.listItem, styles.divider]} onPress={() => setDialog("signout")} testID="sign-out">
            <Ionicons name="log-out-outline" size={22} color={colors.error} />
            <AppText weight="semibold" color={colors.error} style={styles.flex}>
              {tr("Выйти")}
            </AppText>
          </Pressable>
        </View>

        <AppText variant="caption" align="center" style={styles.footer}>
          {tr("Sparky — где учёба интереснее, чем любые игры")}
        </AppText>
      </ScrollView>

      <ConfirmDialog
        visible={dialog === "signout"}
        title={tr("Выйти из аккаунта?")}
        message={mode === "clerk" ? tr("Прогресс сохранится в аккаунте: войди снова на любом устройстве.") : tr("Прогресс сохранится на этом устройстве.")}
        confirmLabel={tr("Выйти")}
        destructive
        onCancel={() => setDialog(null)}
        onConfirm={async () => {
          setDialog(null);
          await flushCloudSync();
          await signOut();
          router.replace("/");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 12,
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 6,
  },
  avatarEdit: {
    position: "absolute",
    right: 2,
    bottom: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  leagues: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: "dashed",
    padding: 14,
    gap: 4,
  },
  leagueRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  tags: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginVertical: 2,
  },
  demo: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  grid: {
    flexDirection: "row",
    borderRadius: radius.xl,
    paddingVertical: 14,
    ...sheet,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 4,
  },
  statDivider: {
    borderLeftWidth: 1.5,
    borderLeftColor: colors.border,
    borderStyle: "dashed",
  },
  statIcon: {
    height: 30,
    justifyContent: "center",
    marginBottom: 2,
  },
  section: {
    marginTop: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: radius.lg,
    padding: 14,
    ...sheet,
  },
  goals: {
    flexDirection: "row",
    gap: 8,
  },
  goal: {
    flex: 1,
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    paddingVertical: 12,
    backgroundColor: colors.white,
  },
  goalActive: {
    borderColor: colors.ink,
    backgroundColor: colors.primary,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  list: {
    borderRadius: radius.lg,
    overflow: "hidden",
    ...sheet,
  },
  passwordBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
    padding: 14,
    marginBottom: 12,
    borderRadius: radius.lg,
    ...sheet,
    borderColor: colors.error,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  langList: {
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  langOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  langOptionOn: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primaryTint,
  },
  langFlag: {
    fontSize: 24,
    lineHeight: 30,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    borderTopWidth: 1.5,
    borderTopColor: colors.border,
  },
  pressed: {
    backgroundColor: colors.surface,
  },
  footer: {
    marginTop: 12,
  },
});
