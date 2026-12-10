import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Mascot } from "@/components/illustrations/Mascot";
import { PlanBadge } from "@/components/PlanBadge";
import { SparksAmount } from "@/components/SparksAmount";
import { SparksCard } from "@/components/SparksCard";
import { NotebookGrid } from "@/components/NotebookGrid";
import { colors, fonts, radius, sheet } from "@/constants/theme";
import { getLesson, getUnit } from "@/data";
import { getPlan, isPaidPlan, PLANS, SUBSCRIPTIONS_ENABLED } from "@/data/plans";
import { useFullAccess } from "@/lib/access";
import { getProject } from "@/data/projects";
import { isCollectible, SHOP_CATEGORIES, SHOP_ITEMS, ShopCategory, ShopItem } from "@/data/shop";
import { DAILY_SPARK_CAP, formatNumber, formatSparks, formatTenge, MIN_WITHDRAWAL, RewardKind, SPARK_REWARDS, rewardFor } from "@/lib/sparks";
import { formatUiDate, tr } from "@/i18n/ui";
import { usePlan } from "@/store/familyStore";
import { useProgressStore } from "@/store/progressStore";
import { type SparkTx, useWalletStore } from "@/store/walletStore";

/** Built during render so tr() picks the current language. */
function earnRules(): { kind: RewardKind; title: string; hint: string }[] {
  return [
    { kind: "lesson", title: tr("Урок"), hint: tr("за каждый новый урок, без ошибок — ещё +{n}", { n: SPARK_REWARDS.perfectLesson }) },
    { kind: "dailyGoal", title: tr("Цель дня"), hint: tr("набери дневную цель XP — раз в день") },
    { kind: "test", title: tr("Тест по теме"), hint: tr("если сдал на 70% и выше") },
    { kind: "challenge", title: tr("Челлендж недели"), hint: tr("3 челленджа каждую неделю — на главной") },
    { kind: "practicum", title: tr("Практикум"), hint: SUBSCRIPTIONS_ENABLED ? tr("тариф «Про» и выше") : tr("проект из раздела «Проекты»") },
    { kind: "bigProject", title: tr("Большой проект"), hint: SUBSCRIPTIONS_ENABLED ? tr("тариф «Макс»") : tr("проект для портфолио") },
  ];
}

/**
 * A history line in the interface language. Titles are saved in Russian when Спарки are paid
 * («Урок «…»», «Челлендж «…»»), so the reward key in `ref` names the lesson, unit or project and
 * its title is shown as it is now (lessons are translated in place).
 */
function txTitle(tx: SparkTx): string {
  const [kind, id] = (tx.ref ?? "").split(":");
  const lesson = kind === "lesson" ? getLesson(id) : undefined;
  if (lesson) return tr("Урок «{title}»", { title: lesson.title });
  const unit = kind === "test" ? getUnit(id) : undefined;
  if (unit) return tr("Тест «{title}»", { title: unit.title });
  const project = kind === "project" ? getProject(id) : undefined;
  if (project) {
    const title = tr(project.title);
    return project.kind === "big" ? tr("Большой проект «{title}»", { title }) : tr("Практикум «{title}»", { title });
  }
  const challenge = /^Челлендж «(.+)»$/.exec(tx.title);
  if (challenge) return tr("Челлендж «{title}»", { title: tr(challenge[1]) });
  return tr(tx.title);
}

function formatDate(iso: string): string {
  return formatUiDate(iso, { month: "short" });
}

export default function SparksScreen() {
  const plan = usePlan();
  const full = useFullAccess();
  const balance = useWalletStore((s) => s.balance);
  const history = useWalletStore((s) => s.history);
  const owned = useWalletStore((s) => s.owned);
  const accessory = useWalletStore((s) => s.accessory);
  const frame = useWalletStore((s) => s.frame);
  const withdrawals = useWalletStore((s) => s.withdrawals);
  const orders = useWalletStore((s) => s.orders);
  const buy = useWalletStore((s) => s.buy);
  const equipAccessory = useWalletStore((s) => s.equipAccessory);
  const equipFrame = useWalletStore((s) => s.equipFrame);
  const freezes = useProgressStore((s) => s.streakFreezes);

  const [category, setCategory] = useState<ShopCategory>("kursik");
  const [pending, setPending] = useState<ShopItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // The wallet was too busy: the rules and the long history open on demand.
  const [earnOpen, setEarnOpen] = useState(false);
  const [historyAll, setHistoryAll] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  const paid = isPaidPlan(plan);
  // Prizes from the shop (real things) are outside the free trial; outfits and frames are fine.
  const giftLocked = pending?.effect.type === "gift" && !full;
  const waiting = withdrawals.filter((w) => w.status === "pending");
  const lastDecided = withdrawals.find((w) => w.status !== "pending");
  const capVars = {
    cap: formatNumber(getPlan(plan).sparkCap),
    day: formatNumber(DAILY_SPARK_CAP),
    paid: formatNumber(PLANS.standard.sparkCap),
  };

  const confirmBuy = () => {
    if (!pending) return;
    const result = buy(pending);
    setNotice(
      result === "ok"
        ? pending.effect.type === "gift"
          ? tr("Приз «{title}» твой! Код получения — в разделе «Мои призы»", { title: tr(pending.title) })
          : tr("Готово! «{title}» уже у тебя", { title: tr(pending.title) })
        : result === "owned"
          ? tr("Это уже есть у тебя")
          : tr("Не хватает Спарков — пройди ещё пару уроков"),
    );
    setPending(null);
  };

  const buyVars = (price: number) => ({
    price: formatSparks(price),
    left: formatNumber(balance - price),
    balance: formatNumber(balance),
  });

  const isEquipped = (item: ShopItem) =>
    (item.effect.type === "accessory" && accessory === item.effect.accessory) ||
    (item.effect.type === "frame" && frame === item.effect.frame);

  const toggleEquip = (item: ShopItem) => {
    if (item.effect.type === "accessory") equipAccessory(isEquipped(item) ? null : item.effect.accessory);
    if (item.effect.type === "frame") equipFrame(isEquipped(item) ? null : item.effect.frame);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <NotebookGrid />
        <View style={styles.header}>
          <View style={styles.headerText}>
            <AppText variant="h1">{tr("Кошелёк")}</AppText>
            <AppText variant="body" color={colors.textSecondary}>
              {tr("Учись и зарабатывай: 1 Спарк = 1 ₸")}
            </AppText>
          </View>
          <Mascot size={84} pose={accessory ? "happy" : "coin"} skin={accessory} />
        </View>

        <SparksCard />

        <View style={styles.actions}>
          <Button
            title={tr("Вывести в ₸")}
            size="sm"
            style={styles.flex}
            onPress={() => router.push("/withdraw")}
            testID="sparks-withdraw"
          />
          <Button
            title={tr("Позвать друга")}
            size="sm"
            variant="secondary"
            style={styles.flex}
            onPress={() => router.push("/referral")}
          />
        </View>

        {waiting.map((w) => (
          <View key={w.id} style={[styles.banner, styles.bannerWait]}>
            <Ionicons name="time-outline" size={20} color={colors.primaryDark} />
            <AppText variant="bodySm" weight="semibold" style={styles.flex}>
              {tr("Вывод {amount} ждёт подтверждения родителя", { amount: formatTenge(w.amount) })}
            </AppText>
          </View>
        ))}
        {waiting.length === 0 && lastDecided && (
          <View style={[styles.banner, lastDecided.status === "approved" ? styles.bannerOk : styles.bannerNo]}>
            <Ionicons
              name={lastDecided.status === "approved" ? "checkmark-circle" : "close-circle"}
              size={20}
              color={lastDecided.status === "approved" ? colors.success : colors.error}
            />
            <AppText variant="bodySm" weight="semibold" style={styles.flex}>
              {lastDecided.status === "approved"
                ? tr("Родитель одобрил вывод {amount}", { amount: formatTenge(lastDecided.amount) })
                : tr("Родитель отклонил вывод — {amount} вернулись на баланс", { amount: formatSparks(lastDecided.amount) })}
            </AppText>
          </View>
        )}

        {/* How to earn: one line with the main rewards, the rest on tap */}
        <View style={styles.card}>
          <Pressable
            onPress={() => setEarnOpen((o) => !o)}
            style={styles.earnHead}
            accessibilityRole="button"
            accessibilityState={{ expanded: earnOpen }}
            testID="sparks-earn"
          >
            <View style={styles.flex}>
              <AppText variant="h3">{tr("Как заработать")}</AppText>
              {!earnOpen && (
                <AppText variant="caption" numberOfLines={2}>
                  {[
                    `${tr("Урок")} +${formatNumber(rewardFor("lesson", plan))}`,
                    `${tr("Тест по теме")} +${formatNumber(rewardFor("test", plan))}`,
                    `${tr("Цель дня")} +${formatNumber(rewardFor("dailyGoal", plan))}`,
                  ].join(" · ")}
                </AppText>
              )}
            </View>
            <Ionicons name={earnOpen ? "chevron-up" : "chevron-down"} size={20} color={colors.textSecondary} />
          </Pressable>
          {earnOpen && <PlanBadge plan={plan} prefix={tr("Тариф: ")} />}
          {earnOpen && earnRules().map((rule) => {
            const needsPlan = rule.kind === "practicum" ? "pro" : rule.kind === "bigProject" ? "max" : null;
            const amount = needsPlan ? SPARK_REWARDS[rule.kind] : rewardFor(rule.kind, plan);
            return (
              <View key={rule.kind} style={styles.rule}>
                <View style={styles.flex}>
                  <AppText variant="body" weight="bold">
                    {rule.title}
                  </AppText>
                  <AppText variant="caption">{rule.hint}</AppText>
                </View>
                <SparksAmount value={amount} signed />
              </View>
            );
          })}
          {earnOpen && <AppText variant="caption" style={styles.footnote}>
            {paid
              ? SUBSCRIPTIONS_ENABLED
                ? tr("На твоём тарифе можно заработать до {cap} Спарков в месяц — если учиться по плану, 5 дней в неделю. За уроки и цель дня — до {day} в день.", capVars)
                : tr("Можно заработать до {cap} Спарков в месяц — если учиться по плану, 5 дней в неделю. За уроки и цель дня — до {day} в день.", capVars)
              : tr("На «Старте» Спарки капают в 14 раз медленнее: до {cap} в месяц. На платном тарифе — до {paid}.", capVars)}{" "}
            {tr("Вывод — от {n} Спарков с согласия родителя.", { n: formatNumber(MIN_WITHDRAWAL) })}
          </AppText>}
          {earnOpen && !paid && <Button title={tr("Попросить родителя о тарифе")} size="sm" onPress={() => router.push("/plans")} />}
        </View>

        {/* Shop */}
        <AppText variant="h3" style={styles.section}>
          {tr("Магазин")}
        </AppText>
        <View style={styles.chips}>
          {SHOP_CATEGORIES.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setCategory(c.id)}
              hitSlop={3}
              style={[styles.chip, category === c.id && styles.chipActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: category === c.id }}
            >
              <AppText variant="bodySm" weight="extrabold" color={category === c.id ? colors.ink : colors.textSecondary}>
                {tr(c.label)}
              </AppText>
            </Pressable>
          ))}
        </View>

        {notice && (
          <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOut.duration(200)} style={styles.notice}>
            <AppText variant="bodySm" weight="bold" color={colors.onPrimary}>
              {notice}
            </AppText>
          </Animated.View>
        )}

        <View style={styles.grid}>
          {SHOP_ITEMS.filter((item) => item.category === category).map((item) => {
            const have = isCollectible(item) && owned.includes(item.id);
            const equipped = isEquipped(item);
            return (
              <View key={item.id} style={[styles.item, equipped && styles.itemEquipped]}>
                <View style={styles.itemArt}>
                  {item.effect.type === "accessory" ? (
                    <Mascot size={78} skin={item.effect.accessory} />
                  ) : (
                    <Text style={styles.emoji}>{item.emoji}</Text>
                  )}
                </View>
                <AppText variant="body" weight="extrabold" numberOfLines={1}>
                  {tr(item.title)}
                </AppText>
                <AppText variant="caption" numberOfLines={2} style={styles.itemText}>
                  {tr(item.description)}
                </AppText>
                {item.effect.type === "freeze" && freezes > 0 && (
                  <AppText variant="caption" weight="bold" color={colors.primaryDark}>
                    {tr("У тебя: {n}", { n: freezes })}
                  </AppText>
                )}
                {have ? (
                  <Button
                    title={equipped ? tr("Снять") : tr("Надеть")}
                    size="sm"
                    variant={equipped ? "outline" : "secondary"}
                    onPress={() => toggleEquip(item)}
                  />
                ) : (
                  <Pressable
                    onPress={() => setPending(item)}
                    style={({ pressed }) => [styles.price, balance < item.price && styles.priceShort, pressed && styles.pricePressed]}
                    accessibilityLabel={tr("Купить за {n}", { n: item.price })}
                  >
                    <SparksAmount value={item.price} size={14} color={colors.onPrimary} />
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>

        {orders.length > 0 && (
          <>
            <AppText variant="h3" style={styles.section}>
              {tr("Мои призы")}
            </AppText>
            <View style={styles.card}>
              {orders.map((order) => (
                <View key={order.id} style={styles.rule}>
                  <View style={styles.flex}>
                    <AppText variant="body" weight="bold">
                      {tr(order.title)}
                    </AppText>
                    <AppText variant="caption">{tr("Покажи код в центре Sparky, {date}", { date: formatDate(order.date) })}</AppText>
                  </View>
                  <Text style={styles.code}>{order.code}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <AppText variant="h3" style={styles.section}>
          {tr("История")}
        </AppText>
        <View style={styles.card}>
          {history.length === 0 ? (
            <View style={styles.empty}>
              <Mascot size={88} pose="coin" />
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.flex}>
                {tr("Пока пусто. Пройди урок — и здесь появятся первые Спарки.")}
              </AppText>
            </View>
          ) : (
            history.slice(0, historyAll ? 15 : 5).map((tx) => (
              <View key={tx.id} style={styles.rule}>
                <View style={styles.flex}>
                  <AppText variant="body" weight="semibold" numberOfLines={1}>
                    {txTitle(tx)}
                  </AppText>
                  <AppText variant="caption">{formatDate(tx.date)}</AppText>
                </View>
                <AppText weight="black" color={tx.amount > 0 ? colors.success : colors.text}>
                  {tx.amount > 0 ? "+" : "−"}
                  {formatNumber(Math.abs(tx.amount))}
                </AppText>
              </View>
            ))
          )}
          {!historyAll && history.length > 5 && (
            <Button title={tr("Показать ещё")} size="sm" variant="outline" onPress={() => setHistoryAll(true)} />
          )}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={pending !== null}
        title={giftLocked ? tr("Призы — в полном доступе") : pending ? tr("Купить «{title}»?", { title: tr(pending.title) }) : ""}
        message={
          giftLocked
            ? tr("Наряды и рамки можно покупать и так, а призы из магазина откроются с полным доступом.")
            : pending
            ? balance >= pending.price
              ? tr("Это стоит {price}. После покупки останется {left}.", buyVars(pending.price))
              : tr("Нужно {price}, а у тебя {balance}. Ещё немного уроков — и хватит!", buyVars(pending.price))
            : ""
        }
        confirmLabel={giftLocked ? tr("Как открыть") : pending && balance >= pending.price ? tr("Купить") : tr("Понятно")}
        onCancel={() => setPending(null)}
        onConfirm={() =>
          giftLocked ? (setPending(null), router.push("/unlock")) : pending && balance >= pending.price ? confirmBuy() : setPending(null)
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 14,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 12,
  },
  bannerWait: {
    backgroundColor: colors.primaryTint,
  },
  bannerOk: {
    backgroundColor: colors.greenSoft,
  },
  bannerNo: {
    backgroundColor: colors.errorSoft,
  },
  card: {
    borderRadius: radius.xl,
    padding: 16,
    gap: 12,
    ...sheet,
  },
  empty: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  earnHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
  },
  rule: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  footnote: {
    lineHeight: 17,
  },
  section: {
    marginTop: 6,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    minHeight: 38,
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.ink,
    boxShadow: `0px 2px 0px ${colors.ink}`,
  },
  notice: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
    padding: 12,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  item: {
    flexBasis: "46%",
    flexGrow: 1,
    borderRadius: radius.xl,
    padding: 12,
    gap: 4,
    ...sheet,
  },
  itemEquipped: {
    borderColor: colors.ink,
    backgroundColor: colors.primaryTint,
    boxShadow: `0px 4px 0px ${colors.ink}`,
  },
  itemArt: {
    height: 84,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  emoji: {
    fontSize: 40,
  },
  itemText: {
    minHeight: 30,
    marginBottom: 6,
  },
  price: {
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
    alignItems: "center",
    justifyContent: "center",
  },
  priceShort: {
    backgroundColor: colors.primarySoft,
  },
  pricePressed: {
    transform: [{ translateY: 2 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  code: {
    fontFamily: fonts.monoBold,
    fontSize: 16,
    color: colors.primaryDark,
  },
});
