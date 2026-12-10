import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ScreenHeader } from "@/components/ScreenHeader";
import { colors, fonts, radius, shadows } from "@/constants/theme";
import {
  OFFLINE_PRICE,
  Plan,
  PLAN_ORDER,
  PLANS,
  planRank,
  SUBSCRIPTION_DISCOUNT,
  SUBSCRIPTION_MONTHS,
  PAID_SPARK_CAP,
  SUBSCRIPTIONS_ENABLED,
  subscriptionMonthly,
  subscriptionTotal,
} from "@/data/plans";
import { formatNumber, formatTenge, FREE_PLAN_SLOWDOWN } from "@/lib/sparks";
import { familyPlan, useFamilyStore } from "@/store/familyStore";
import { APP_URL } from "@/lib/links";
import { formatUiDate, tr } from "@/i18n/ui";

// A function, not a constant: tr() must run during render (the language can change).
const reasons = () => [
  { icon: "pricetag" as const, title: tr("В 4–8 раз дешевле офлайна"), text: tr("Методика нашей офлайн-школы: от {from} вместо {offline} в месяц", { from: formatTenge(PLANS.standard.price), offline: formatTenge(OFFLINE_PRICE) }) },
  { icon: "home" as const, title: tr("Дома, в любое время"), text: tr("Приложение и веб-версия — не нужно возить ребёнка через весь город") },
  { icon: "flash" as const, title: tr("Мотивация встроена"), text: tr("Спарки: ребёнок зарабатывает до {cap} в месяц за свои успехи", { cap: formatTenge(PAID_SPARK_CAP) }) },
];

// The school plan «Старт» isn't sold, so the showcase lists paid plans only.
const SHOWCASE = PLAN_ORDER.filter((id) => PLANS[id].price > 0);

function formatDate(iso: string): string {
  return formatUiDate(iso, { year: true });
}

/**
 * Plans. A child never sees prices — only «Попросить родителя». A parent (from the cabinet) sees
 * prices and leaves a request: there are no payments in the app, a manager grants access.
 */
export default function PlansScreen() {
  // Subscriptions are off (SUBSCRIPTIONS_ENABLED): old links and bookmarks lead home.
  if (!SUBSCRIPTIONS_ENABLED) return <Redirect href="/" />;
  return <Plans />;
}

function Plans() {
  const { parent } = useLocalSearchParams<{ parent?: string }>();
  const isParent = parent === "1";
  const current = useFamilyStore((s) => familyPlan(s));
  const paidUntil = useFamilyStore((s) => s.paidUntil);
  const requests = useFamilyStore((s) => s.requests);
  const requestPlan = useFamilyStore((s) => s.requestPlan);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  const ask = (plan: Plan) => {
    const created = requestPlan(plan.id);
    setNotice(
      created
        ? tr("Просьба о тарифе «{plan}» отправлена в кабинет родителя 📨", { plan: tr(plan.name) })
        : tr("Просьба о тарифе «{plan}» уже ждёт родителя", { plan: tr(plan.name) }),
    );
    Share.share({
      message: tr("Привет! Хочу заниматься в Sparky по тарифу «{plan}»: {tagline}. За уроки я буду получать Спарки — до {cap} в месяц! Оставь заявку в кабинете родителя: {url}", { plan: tr(plan.name), tagline: tr(plan.tagline).toLowerCase(), cap: formatTenge(PAID_SPARK_CAP), url: APP_URL }),
    }).catch(() => {});
  };

  const leaveRequest = (plan: Plan) =>
    router.push({ pathname: "/request", params: { plan: plan.id, months: String(SUBSCRIPTION_MONTHS) } });

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title={isParent ? tr("Тарифы для родителя") : tr("Тарифы")} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {isParent ? (
          <View style={styles.hero}>
            <AppText variant="h2">{tr("Учёба, которая платит")}</AppText>
            <AppText variant="body" color={colors.textSecondary}>
              {tr("Методика нашей офлайн-школы — в приложении. Абонемент на {months} месяцев, предоплата, скидка {discount}%.", { months: SUBSCRIPTION_MONTHS, discount: Math.round(SUBSCRIPTION_DISCOUNT * 100) })}
            </AppText>
            <View style={styles.compare}>
              <View style={styles.compareCol}>
                <AppText variant="caption">{tr("Наш офлайн")}</AppText>
                <Text style={styles.offline}>{formatTenge(OFFLINE_PRICE)}</Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={colors.textMuted} />
              <View style={styles.compareCol}>
                <AppText variant="caption">Sparky</AppText>
                <Text style={styles.online}>{tr("от {n}", { n: formatTenge(PLANS.standard.price) })}</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.hero}>
            <AppText variant="h2">{tr("Больше курсов и Спарков")}</AppText>
            <AppText variant="body" color={colors.textSecondary}>
              {current === "start"
                ? tr("Сейчас у тебя тариф «Старт». На платном тарифе Спарки капают в {x} раз быстрее — до {cap} в месяц. Выбери тариф и попроси родителя.", { x: FREE_PLAN_SLOWDOWN, cap: formatNumber(PAID_SPARK_CAP) })
                : tr("Сейчас у тебя тариф «{plan}». Хочешь ещё больше курсов — попроси родителя.", { plan: tr(PLANS[current].name) })}
            </AppText>
          </View>
        )}

        {notice && (
          <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOut.duration(200)} style={styles.notice}>
            <AppText variant="bodySm" weight="bold" color={colors.onPrimary}>
              {notice}
            </AppText>
          </Animated.View>
        )}

        {SHOWCASE.map((id) => {
          const plan = PLANS[id];
          const isCurrent = id === current;
          const pending = requests.some((r) => r.status === "pending" && r.planId === id);
          return (
            <View key={id} style={[styles.plan, plan.popular && styles.planPopular, isCurrent && styles.planCurrent]}>
              <View style={styles.planHead}>
                <AppText variant="h3" style={styles.flex}>
                  {tr(plan.name)}
                </AppText>
                {plan.popular && (
                  <View style={styles.popular}>
                    <AppText variant="caption" weight="extrabold" color={colors.primary}>
                      {tr("Основной")}
                    </AppText>
                  </View>
                )}
                {isCurrent && (
                  <View style={styles.currentBadge}>
                    <AppText variant="caption" weight="extrabold" color={colors.onPrimary}>
                      {isParent ? tr("Ваш тариф") : tr("Твой тариф")}
                    </AppText>
                  </View>
                )}
              </View>
              {isParent && (
                <>
                  <Text style={styles.price}>
                    {formatNumber(plan.price)} ₸<Text style={styles.perMonth}>{tr(" / мес")}</Text>
                  </Text>
                  <AppText variant="bodySm" color={colors.textSecondary}>
                    {tr("Абонемент {months} мес: {total} ({monthly} в месяц)", {
                      months: SUBSCRIPTION_MONTHS,
                      total: formatTenge(subscriptionTotal(plan)),
                      monthly: formatTenge(subscriptionMonthly(plan)),
                    })}
                  </AppText>
                </>
              )}
              <AppText variant="body" weight="bold">
                {tr(plan.tagline)}
              </AppText>
              <View style={styles.features}>
                {plan.features.map((feature) => (
                  <View key={feature} style={styles.feature}>
                    <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                    <AppText variant="bodySm" style={styles.flex}>
                      {tr(feature)}
                    </AppText>
                  </View>
                ))}
              </View>

              {isCurrent && paidUntil && (
                <AppText variant="bodySm" weight="bold" color={colors.primaryDark}>
                  {tr("Доступ открыт до {date}", { date: formatDate(paidUntil) })}
                </AppText>
              )}
              {isParent ? (
                <Button
                  title={isCurrent ? tr("Продлить — оставить заявку") : tr("Оставить заявку")}
                  variant={plan.popular ? "primary" : "secondary"}
                  icon="paper-plane-outline"
                  onPress={() => leaveRequest(plan)}
                  testID={`plan-request-${id}`}
                />
              ) : planRank(id) > planRank(current) ? (
                <Button
                  title={pending ? tr("Просьба уже отправлена") : tr("Попросить родителя")}
                  variant={plan.popular ? "primary" : "secondary"}
                  icon={pending ? "time-outline" : "paper-plane-outline"}
                  onPress={() => ask(plan)}
                  testID={`plan-ask-${id}`}
                />
              ) : null}
            </View>
          );
        })}

        {isParent && (
          <>
            <AppText variant="h3" style={styles.section}>
              {tr("Почему родители выбирают Sparky")}
            </AppText>
            {reasons().map((reason) => (
              <View key={reason.title} style={styles.reason}>
                <View style={styles.reasonIcon}>
                  <Ionicons name={reason.icon} size={20} color={colors.onPrimary} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="body" weight="extrabold">
                    {reason.title}
                  </AppText>
                  <AppText variant="bodySm" color={colors.textSecondary}>
                    {reason.text}
                  </AppText>
                </View>
              </View>
            ))}
            <View style={styles.howTo}>
              <Ionicons name="information-circle-outline" size={20} color={colors.primaryDark} />
              <AppText variant="bodySm" style={styles.flex}>
                {tr("Оплаты в приложении нет: менеджер Sparky свяжется с вами, выставит счёт и пришлёт код доступа. Код вводится в кабинете родителя.")}
              </AppText>
            </View>
          </>
        )}

        <Pressable onPress={() => router.push("/parent")} style={styles.parentLink} hitSlop={8}>
          <Ionicons name={isParent ? "key-outline" : "lock-closed-outline"} size={16} color={colors.primaryDark} />
          <AppText variant="body" weight="bold" color={colors.primaryDark}>
            {isParent ? tr("У меня есть код доступа") : tr("Я родитель — оставить заявку")}
          </AppText>
        </Pressable>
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
    paddingBottom: 40,
    gap: 14,
  },
  hero: {
    gap: 8,
  },
  compare: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 4,
  },
  compareCol: {
    flex: 1,
    gap: 2,
  },
  offline: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.textSecondary,
    textDecorationLine: "line-through",
  },
  online: {
    fontFamily: fonts.black,
    fontSize: 19,
    color: colors.primaryDark,
  },
  notice: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: 12,
  },
  plan: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 18,
    gap: 8,
    ...shadows.soft,
  },
  planPopular: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  planCurrent: {
    backgroundColor: colors.primaryTint,
  },
  planHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  popular: {
    backgroundColor: colors.dark,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  currentBadge: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  price: {
    fontFamily: fonts.black,
    fontSize: 30,
    lineHeight: 36,
    color: colors.text,
  },
  perMonth: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textSecondary,
  },
  features: {
    gap: 6,
    marginVertical: 4,
  },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  section: {
    marginTop: 8,
  },
  reason: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  reasonIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  howTo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.lg,
    padding: 12,
    marginTop: 4,
  },
  parentLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 8,
  },
});
