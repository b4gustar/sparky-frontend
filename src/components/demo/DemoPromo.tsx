import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  BounceIn,
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { colors, fonts } from "@/constants/theme";
import { tr, trPlural } from "@/i18n/ui";
import { clockParts, trackDemo } from "@/lib/demo";
import { playSound } from "@/lib/sound";

import { Confetti } from "./Celebrations";
import { DemoBackdrop, type DemoGradient } from "./DemoBackdrop";

// Акция в демо для родителей (после видео и в финале): огромный таймер «Осталось только 5:00:00»
// — 5 часов с ПЕРВОГО открытия ссылки (openedAt с сервера, одинаково при каждом открытии),
// розыгрыш (путёвка на море на выбор + 5 ноутбуков, 1 месяц = 1 билет, «6 + 6» = 9 билетов, середина февраля)
// и оффер «6 + 6 месяцев». Условия совпадают с promo.sparky.plus и Instagram (12.11.2026).
// Цен нет: только оффер и «Записаться» — менеджер, который прислал ссылку, всё оформит.

const PROMO_GRADIENT: DemoGradient = ["#FF3D6E", "#FF8A00", "#FFC400"];
const RAFFLE_GRADIENT: DemoGradient = ["#00B8F0", "#8B5CF6", "#FF5E8A"];
const BASE_TICKETS = 6;
const BONUS_TICKETS = 3;
const ALL_TICKETS = BASE_TICKETS + BONUS_TICKETS;

/** Milliseconds left until `endsAt` (null — no promo), ticking every second. */
export function usePromoLeft(endsAt: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return endsAt === null ? null : Math.max(0, endsAt - now);
}

/** A soft endless pulse (off with reduced motion). */
function usePulse(scale = 1.08, duration = 700) {
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    t.set(withRepeat(withSequence(withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration, easing: Easing.inOut(Easing.quad) })), -1));
  }, [t, duration, reduceMotion]);
  return useAnimatedStyle(() => ({ transform: [{ scale: 1 + t.value * (scale - 1) }] }));
}

// ---------- the timer ----------

function DigitBox({ value, label, size }: { value: string; label: string; size: number }) {
  return (
    <View style={styles.digitCol}>
      <View style={[styles.digitBox, { width: size, height: size * 1.05, borderRadius: size * 0.26 }]}>
        {/* A new value pops in: the seconds box "ticks". */}
        <Animated.Text key={value} entering={ZoomIn.duration(220)} style={[styles.digit, { fontSize: size * 0.48, lineHeight: size * 0.62 }]}>
          {value}
        </Animated.Text>
      </View>
      <Text style={styles.digitLabel}>{label}</Text>
    </View>
  );
}

/** «04 : 59 : 59» in three big boxes; `compact` — one line for cards. */
export function PromoTimer({ left, compact = false }: { left: number; compact?: boolean }) {
  const { width } = useWindowDimensions();
  const [h, m, s] = clockParts(left);
  const pulse = usePulse(1.04, 500);
  if (compact) {
    return (
      <Animated.View style={[styles.compactTimer, pulse]}>
        <Text style={styles.compactIcon}>⏳</Text>
        <Text style={styles.compactDigits}>{`${h}:${m}:${s}`}</Text>
      </Animated.View>
    );
  }
  // Three boxes and two colons fill the column (max 480) on any phone.
  const size = Math.min(118, (Math.min(width, 480) - 32 - 2 * 22) / 3 - 6);
  return (
    <View style={styles.timerRow} accessibilityRole="timer" accessibilityLabel={`${h}:${m}:${s}`}>
      <DigitBox value={h} size={size} label={tr("часов")} />
      <Text style={[styles.colon, { fontSize: size * 0.45 }]}>:</Text>
      <DigitBox value={m} size={size} label={tr("минут")} />
      <Text style={[styles.colon, { fontSize: size * 0.45 }]}>:</Text>
      <DigitBox value={s} size={size} label={tr("секунд")} />
    </View>
  );
}

// ---------- raffle tickets ----------

function Ticket({ n, bonus }: { n: number; bonus: boolean }) {
  return (
    <Animated.View entering={BounceIn.duration(600)} style={[styles.ticket, bonus && styles.ticketBonus, { transform: [{ rotate: `${n % 2 ? -6 : 5}deg` }] }]}>
      <View style={[styles.notch, styles.notchLeft]} />
      <View style={[styles.notch, styles.notchRight]} />
      <Text style={styles.ticketStar}>{bonus ? "🎁" : "🎟️"}</Text>
      <Text style={styles.ticketNo}>{n}</Text>
    </Animated.View>
  );
}

/** Tickets fly in one by one: 6 for 6 months, then +3 gold ones — the counter runs 6 → 9. */
export function Tickets({ animate = true }: { animate?: boolean }) {
  const reduceMotion = useReducedMotion();
  const instant = reduceMotion || !animate;
  const [count, setCount] = useState(() => (instant ? ALL_TICKETS : 0));
  useEffect(() => {
    if (instant) return;
    let n = 0;
    let id: ReturnType<typeof setTimeout>;
    const step = () => {
      n += 1;
      setCount(n);
      playSound(n > BASE_TICKETS ? "coin" : "pop");
      // A pause after the 6th ticket, before the gift ones.
      if (n < ALL_TICKETS) id = setTimeout(step, n === BASE_TICKETS ? 1100 : 260);
    };
    id = setTimeout(step, 500);
    return () => clearTimeout(id);
  }, [instant]);

  const shown = count;
  const bonusOn = shown > BASE_TICKETS;
  return (
    <View style={styles.ticketsWrap}>
      <View style={styles.counterRow}>
        <Animated.Text key={shown} entering={ZoomIn.springify().damping(9)} style={[styles.counter, bonusOn && styles.counterHot]}>
          {shown}
        </Animated.Text>
        <AppText variant="h3" weight="black">
          {trPlural(shown, ["билет", "билета", "билетов"])}
        </AppText>
      </View>
      <View style={styles.ticketRow}>
        {Array.from({ length: Math.min(shown, BASE_TICKETS) }).map((_, i) => (
          <Ticket key={i} n={i + 1} bonus={false} />
        ))}
      </View>
      <View style={[styles.ticketRow, styles.bonusRow]}>
        {Array.from({ length: Math.max(0, shown - BASE_TICKETS) }).map((_, i) => (
          <Ticket key={i} n={BASE_TICKETS + i + 1} bonus />
        ))}
        {!bonusOn && (
          <View style={styles.bonusHint}>
            <AppText variant="bodySm" weight="black" color={colors.primaryDark}>
              {tr("+3 в подарок по акции…")}
            </AppText>
          </View>
        )}
      </View>
      {shown === ALL_TICKETS && (
        <Animated.View entering={ZoomIn.springify().damping(8)} style={styles.chanceChip}>
          <Text style={styles.chanceBig}>{tr("9× шанс")}</Text>
          <Text style={styles.chanceText}>{tr("9 шансов вместо 6")}</Text>
        </Animated.View>
      )}
    </View>
  );
}

function Prize({ icon, title }: { icon: string; title: string }) {
  const pulse = usePulse(1.12, 900);
  return (
    <View style={styles.prize}>
      <Animated.Text style={[styles.prizeIcon, pulse]}>{icon}</Animated.Text>
      <AppText variant="body" weight="black" align="center">
        {title}
      </AppText>
    </View>
  );
}

/** The raffle card: prizes, the draw date, the ticket rules and the tickets. */
export function RaffleCard({ animate = true }: { animate?: boolean }) {
  return (
    <View style={styles.card}>
      <View style={styles.raffleBadge}>
        <Text style={styles.raffleBadgeText}>{tr("🎉 РОЗЫГРЫШ")}</Text>
      </View>
      <AppText variant="h2" align="center">
        {tr("Путёвка на море и 5 ноутбуков")}
      </AppText>
      <View style={styles.prizes}>
        <Prize icon="🏝️" title={tr("Путёвка на море")} />
        <Prize icon="💻" title={tr("5 ноутбуков для учёбы")} />
      </View>
      <AppText variant="body" weight="bold" align="center" color={colors.textSecondary}>
        {tr("Страна на выбор: Таиланд · Египет · Вьетнам · Турция · Бали")}
      </AppText>
      <View style={styles.drawDate}>
        <Text style={styles.drawDateIcon}>📅</Text>
        <AppText variant="body" weight="black" color={colors.white} style={styles.flex}>
          {tr("Розыгрыш — в середине февраля, точную дату объявим ближе")}
        </AppText>
      </View>
      <View style={styles.rules}>
        {[
          ["🎟️", tr("1 оплаченный месяц учёбы = 1 билет = 1 шанс")],
          ["📚", tr("6 месяцев = 6 билетов")],
          ["🎁", tr("По акции «6 + 6» — ещё 3 билета: 9 попыток")],
        ].map(([icon, text]) => (
          <View key={text} style={styles.ruleRow}>
            <Text style={styles.ruleIcon}>{icon}</Text>
            <AppText variant="bodyLg" weight="bold" style={styles.flex}>
              {text}
            </AppText>
          </View>
        ))}
      </View>
      <Tickets animate={animate} />
    </View>
  );
}

// ---------- the offer «6 + 6» (finale) ----------

/** The finale's big offer: 6 + 6 months, the 5-hour timer, 9 tickets and «Записаться». */
export function OfferCard({ promoEndsAt, onCta }: { promoEndsAt: number | null; onCta: () => void }) {
  const left = usePromoLeft(promoEndsAt);
  const [asked, setAsked] = useState(false);
  const over = left !== null && left <= 0;
  const pulse = usePulse(1.05, 650);
  return (
    <View style={[styles.card, styles.offerCard]}>
      <View style={styles.hotBadge}>
        <Text style={styles.hotBadgeText}>{over ? tr("Акция закончилась") : tr("🔥 АКЦИЯ")}</Text>
      </View>
      <View style={styles.offerRow}>
        <View style={styles.offerBox}>
          <Text style={styles.offerNum}>6</Text>
          <Text style={styles.offerUnit}>{tr("месяцев")}</Text>
        </View>
        <Text style={styles.offerPlus}>+</Text>
        <Animated.View style={[styles.offerBox, styles.offerGift, pulse]}>
          <Text style={styles.offerNum}>6</Text>
          <Text style={styles.offerUnit}>{tr("в подарок")}</Text>
        </Animated.View>
      </View>
      <AppText variant="h2" align="center" color={colors.white}>
        {tr("6 месяцев + 6 месяцев в подарок")}
      </AppText>
      <AppText variant="bodyLg" weight="bold" align="center" color={colors.white}>
        {tr("Целый год учёбы по цене полугода")}
      </AppText>
      {left !== null && !over && (
        <View style={styles.center}>
          <AppText variant="body" weight="black" color={colors.white}>
            {tr("Осталось только")}
          </AppText>
          <PromoTimer left={left} compact />
        </View>
      )}
      <View style={styles.offerTickets}>
        <Text style={styles.offerTicketsIcon}>🎟️×9</Text>
        <AppText variant="body" weight="bold" style={styles.flex}>
          {tr("+ 9 билетов на розыгрыш путёвки на море 🏝️ и 5 ноутбуков 💻")}
        </AppText>
      </View>
      {asked ? (
        <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.askedNote}>
          <AppText variant="bodyLg" weight="black" align="center">
            {tr("Отлично! 🎉")}
          </AppText>
          <AppText variant="body" weight="bold" align="center">
            {tr("Напишите менеджеру, который прислал эту ссылку, «Хочу 6+6» — он закрепит за вами акцию и 9 билетов.")}
          </AppText>
        </Animated.View>
      ) : (
        <Button
          title={tr("Записаться")}
          variant="white"
          icon="sparkles"
          onPress={() => {
            setAsked(true);
            playSound("unlock");
            onCta();
          }}
        />
      )}
    </View>
  );
}

// ---------- the full-screen promo after the video ----------

function PromoPage({ left, onNext }: { left: number | null; onNext: () => void }) {
  const pulse = usePulse(1.1, 600);
  const over = left !== null && left <= 0;
  return (
    <View style={styles.page}>
      <Animated.View entering={ZoomIn.springify().damping(9)} style={[styles.hotBadge, styles.hotBadgeBig, pulse]}>
        <Text style={[styles.hotBadgeText, styles.hotBadgeTextBig]}>{tr("🔥 АКЦИЯ")}</Text>
      </Animated.View>
      {over ? (
        <Animated.View entering={FadeIn.duration(500)} style={styles.center}>
          <Mascot size={150} pose="sad" />
          <Text style={styles.heroTitle}>{tr("Акция закончилась")}</Text>
          <AppText variant="bodyLg" weight="bold" align="center" color={colors.white}>
            {tr("Напишите менеджеру, который прислал ссылку, — он расскажет, что есть сейчас.")}
          </AppText>
        </Animated.View>
      ) : (
        <>
          <Animated.Text entering={FadeInDown.delay(150).springify().damping(12)} style={styles.heroTitle}>
            {tr("Осталось только")}
          </Animated.Text>
          <Animated.View entering={FadeInDown.delay(300).springify().damping(12)}>
            <PromoTimer left={left ?? 0} />
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(500).springify().damping(14)} style={styles.teaser}>
            <Text style={styles.teaserBig}>{tr("6 месяцев + 6 в подарок 🎁")}</Text>
            <AppText variant="bodyLg" weight="bold" align="center" color={colors.white}>
              {tr("и 9 билетов на розыгрыш — только 5 часов с первого открытия ссылки")}
            </AppText>
          </Animated.View>
        </>
      )}
      <Animated.View entering={FadeInDown.delay(700).springify().damping(14)} style={styles.pageButton}>
        <Button title={tr("Что за розыгрыш?")} variant="white" icon="gift" onPress={() => (playSound("pop"), onNext())} />
      </Animated.View>
    </View>
  );
}

function RafflePage({ onNext }: { onNext: () => void }) {
  return (
    <View style={styles.page}>
      <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.full}>
        <RaffleCard />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(400).springify().damping(14)} style={styles.pageButton}>
        <Button title={tr("Смотреть демо")} variant="white" icon="rocket" onPress={() => (playSound("pop"), onNext())} />
      </Animated.View>
    </View>
  );
}

/** Between the video and the tour: the promo timer, then the raffle (each page is a tour_step event). */
export function DemoPromo({ token, promoEndsAt, onDone }: { token: string; promoEndsAt: number | null; onDone: () => void }) {
  const [page, setPage] = useState<"promo" | "raffle">("promo");
  const [burst, setBurst] = useState(0);
  const left = usePromoLeft(promoEndsAt);

  useEffect(() => {
    trackDemo(token, `tour_step:${page}`);
    const id = setTimeout(() => setBurst((n) => n + 1), 350);
    return () => clearTimeout(id);
  }, [page, token]);

  return (
    <View style={styles.root}>
      <DemoBackdrop colors={page === "promo" ? PROMO_GRADIENT : RAFFLE_GRADIENT} step={page} />
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View key={page} style={styles.stage}>
            {page === "promo" ? <PromoPage left={left} onNext={() => setPage("raffle")} /> : <RafflePage onNext={onDone} />}
          </View>
        </ScrollView>
      </SafeAreaView>
      <Confetti burst={burst} count={56} />
    </View>
  );
}

const INK = colors.ink;
const CARD_SHADOW = "0px 6px 0px rgba(21, 23, 29, 0.14), 0px 18px 40px rgba(21, 23, 29, 0.18)";

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#FF8A00",
    overflow: "hidden",
  },
  flex: {
    flex: 1,
  },
  full: {
    width: "100%",
  },
  center: {
    alignItems: "center",
    gap: 6,
  },
  scroll: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 40,
    justifyContent: "center",
  },
  stage: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  page: {
    alignItems: "center",
    gap: 18,
  },
  pageButton: {
    width: "100%",
  },
  heroTitle: {
    fontFamily: fonts.displayBlack,
    fontSize: 30,
    lineHeight: 38,
    color: colors.white,
    textAlign: "center",
    textShadowColor: "rgba(43, 29, 20, 0.35)",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 0,
  },
  hotBadge: {
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#FFE14D",
    borderWidth: 2,
    borderColor: INK,
    boxShadow: `0px 4px 0px ${INK}`,
  },
  hotBadgeBig: {
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  hotBadgeText: {
    fontFamily: fonts.displayBlack,
    fontSize: 15,
    letterSpacing: 1.5,
    color: INK,
  },
  hotBadgeTextBig: {
    fontSize: 22,
  },
  // timer
  timerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 4,
  },
  digitCol: {
    alignItems: "center",
    gap: 8,
  },
  digitBox: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: INK,
    boxShadow: `0px 7px 0px ${INK}, 0px 18px 36px rgba(43, 29, 20, 0.3)`,
    overflow: "hidden",
  },
  digit: {
    fontFamily: fonts.displayBlack,
    color: INK,
    letterSpacing: -1,
  },
  digitLabel: {
    fontFamily: fonts.black,
    fontSize: 14,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.white,
  },
  colon: {
    fontFamily: fonts.displayBlack,
    color: colors.white,
    width: 18,
    textAlign: "center",
    marginTop: 18,
  },
  compactTimer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: INK,
    boxShadow: `0px 4px 0px ${INK}`,
  },
  compactIcon: {
    fontSize: 22,
  },
  compactDigits: {
    fontFamily: fonts.displayBlack,
    fontSize: 28,
    color: INK,
    fontVariant: ["tabular-nums"],
  },
  teaser: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: 24,
    backgroundColor: "rgba(43, 29, 20, 0.28)",
    width: "100%",
  },
  teaserBig: {
    fontFamily: fonts.displayBlack,
    fontSize: 22,
    lineHeight: 30,
    color: "#FFF3B0",
    textAlign: "center",
  },
  // cards
  card: {
    gap: 14,
    padding: 20,
    borderRadius: 28,
    backgroundColor: colors.white,
    boxShadow: CARD_SHADOW,
    width: "100%",
  },
  raffleBadge: {
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#8B5CF6",
  },
  raffleBadgeText: {
    fontFamily: fonts.displayBlack,
    fontSize: 14,
    letterSpacing: 1.5,
    color: colors.white,
  },
  prizes: {
    flexDirection: "row",
    gap: 10,
  },
  prize: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 22,
    backgroundColor: "#FFF4E0",
    borderWidth: 2,
    borderColor: "#FFD9A0",
  },
  prizeIcon: {
    fontSize: 54,
    lineHeight: 66,
  },
  drawDate: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#FF3D6E",
    boxShadow: "0px 4px 0px #C2244F",
  },
  drawDateIcon: {
    fontSize: 32,
  },
  rules: {
    gap: 8,
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  ruleIcon: {
    fontSize: 24,
    width: 32,
    textAlign: "center",
  },
  // tickets
  ticketsWrap: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 22,
    backgroundColor: "#FFF8EC",
    overflow: "hidden",
  },
  counterRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  counter: {
    fontFamily: fonts.displayBlack,
    fontSize: 52,
    lineHeight: 60,
    color: colors.primaryDeep,
  },
  counterHot: {
    color: "#E0245E",
  },
  ticketRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    minHeight: 60,
  },
  bonusRow: {
    alignItems: "center",
  },
  ticket: {
    width: 38,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: INK,
    boxShadow: `0px 3px 0px ${INK}`,
  },
  ticketBonus: {
    backgroundColor: "#FFD400",
  },
  notch: {
    position: "absolute",
    top: 22,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FFF8EC",
    borderWidth: 2,
    borderColor: INK,
  },
  notchLeft: {
    left: -6,
  },
  notchRight: {
    right: -6,
  },
  ticketStar: {
    fontSize: 14,
  },
  ticketNo: {
    fontFamily: fonts.displayBlack,
    fontSize: 16,
    color: INK,
  },
  bonusHint: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.primary,
  },
  chanceChip: {
    alignItems: "center",
    paddingHorizontal: 22,
    paddingVertical: 8,
    borderRadius: 22,
    backgroundColor: "#E0245E",
    boxShadow: "0px 4px 0px #9E1340",
  },
  chanceBig: {
    fontFamily: fonts.displayBlack,
    fontSize: 22,
    color: "#FFE14D",
    textAlign: "center",
  },
  chanceText: {
    fontFamily: fonts.black,
    fontSize: 15,
    color: colors.white,
    textAlign: "center",
  },
  // offer
  offerCard: {
    alignItems: "stretch",
    backgroundColor: "#FF3D6E",
    borderWidth: 3,
    borderColor: INK,
    boxShadow: `0px 7px 0px ${INK}, 0px 20px 44px rgba(255, 61, 110, 0.45)`,
  },
  offerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  offerBox: {
    width: 112,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: INK,
    boxShadow: `0px 5px 0px ${INK}`,
  },
  offerGift: {
    backgroundColor: "#FFE14D",
  },
  offerNum: {
    fontFamily: fonts.displayBlack,
    fontSize: 54,
    lineHeight: 62,
    color: INK,
  },
  offerUnit: {
    fontFamily: fonts.black,
    fontSize: 14,
    color: INK,
  },
  offerPlus: {
    fontFamily: fonts.displayBlack,
    fontSize: 40,
    color: colors.white,
  },
  offerTickets: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "#FFF4E0",
  },
  offerTicketsIcon: {
    fontFamily: fonts.displayBlack,
    fontSize: 18,
    color: INK,
  },
  askedNote: {
    gap: 6,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#FFE14D",
    borderWidth: 2,
    borderColor: INK,
  },
});
