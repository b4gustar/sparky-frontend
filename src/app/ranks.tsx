import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, Path, RadialGradient, Stop } from "react-native-svg";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ArtImage } from "@/components/illustrations/Art";
import { ProgressBar } from "@/components/ProgressBar";
import { clay, colors, fonts, radius, shadows } from "@/constants/theme";
import { LESSONS } from "@/data";
import { CAT_STAGES, type CatStage, rankFor, RANKS, XP_REWARDS } from "@/data/ranks";
import { useMyCat } from "@/lib/myCat";
import { playSound } from "@/lib/sound";
import { formatNumber } from "@/lib/sparks";
import { useProgressStore } from "@/store/progressStore";
import { tr } from "@/i18n/ui";

// The student's character full screen: THEIR cat (the one on the avatar) at the current rank, with
// light rays and a glow, XP to the next rank, and the evolution strip — reached stages in color,
// future ones as mystery silhouettes that can be peeked at. Opened from the rank card in the profile.

const LESSON_XP = Math.min(...LESSONS.map((l) => l.xp));

// A function, not a constant: tr() must run during render (the language can change).
const ways = (): { icon: keyof typeof Ionicons.glyphMap; title: string; xp: string }[] => [
  { icon: "book", title: tr("Урок"), xp: `+${LESSON_XP} XP` },
  { icon: "checkmark-done", title: tr("Тест темы"), xp: `+${XP_REWARDS.test} XP` },
  { icon: "barbell", title: tr("Практика"), xp: `+${XP_REWARDS.practice} XP` },
];

/** Sky behind the cat for each stage: warm kitten → blue student → … → golden legend. */
const SKIES: Record<CatStage["id"], [string, string, string]> = {
  1: ["#FFB547", "#FFE2B8", colors.background],
  2: ["#5AA9FF", "#CFE6FF", colors.background],
  3: ["#8B7CFF", "#DCD6FF", colors.background],
  4: ["#FF6B6B", "#FFD2C7", colors.background],
  5: ["#12C2B4", "#BFF3EE", colors.background],
  6: ["#FFB800", "#FFEBA3", colors.background],
};

/** Twinkling sparkles around the cat (positions in % of the hero). */
const SPARKLES = [
  { top: "8%", left: "8%", size: 24, color: "#FFFFFF", delay: 0 },
  { top: "16%", right: "7%", size: 30, color: "#FFF3B0", delay: 500 },
  { top: "58%", left: "3%", size: 18, color: "#FFFFFF", delay: 900 },
  { top: "68%", right: "10%", size: 22, color: "#FFF3B0", delay: 300 },
  { top: "36%", left: "16%", size: 14, color: "#FFFFFF", delay: 1200 },
] as const;

/** 12 light rays as one SVG path (a wheel of thin wedges around the center of a 200×200 box). */
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const w = Math.PI / 30;
  const p = (ang: number) => `${100 + Math.cos(ang) * 140},${100 + Math.sin(ang) * 140}`;
  return `M100,100 L${p(a - w)} L${p(a + w)} Z`;
}).join(" ");

function Sparkle({ size, color, delay, style }: { size: number; color: string; delay: number; style: object }) {
  const reduceMotion = useReducedMotion();
  const glow = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    glow.set(withDelay(delay, withRepeat(withSequence(withTiming(0.25, { duration: 900 }), withTiming(1, { duration: 900 })), -1)));
  }, [reduceMotion, glow, delay]);
  const animated = useAnimatedStyle(() => ({ opacity: glow.get(), transform: [{ scale: 0.7 + glow.get() * 0.3 }] }));
  return (
    <Animated.View style={[styles.sparkle, style, animated]}>
      <Ionicons name="sparkles" size={size} color={color} />
    </Animated.View>
  );
}

export default function RanksScreen() {
  const totalXp = useProgressStore((s) => s.totalXp);
  const cat = useMyCat();
  const { rank, next, progress, left } = rankFor(totalXp);
  const reachedStage = rank.stage;
  // A tapped stage on the evolution strip is shown in the hero («подсмотреть»); null = current.
  const [peek, setPeek] = useState<CatStage["id"] | null>(null);
  const shown = peek ?? reachedStage;
  const shownLocked = shown > reachedStage;
  const unlockRank = RANKS.find((r) => r.stage === shown) ?? RANKS[0];
  const evolution = RANKS.find((r) => r.stage > reachedStage) ?? null;

  // Sized by the hero's own width: window dimensions are 0×0 in the static HTML.
  const { height } = useWindowDimensions();
  const [heroWidth, setHeroWidth] = useState(0);
  const byWidth = heroWidth > 0 ? heroWidth - 64 : 240;
  const byHeight = height > 0 ? height * 0.34 : 300;
  const artSize = Math.round(Math.max(160, Math.min(byWidth, byHeight, 300)));

  const reduceMotion = useReducedMotion();
  const lift = useSharedValue(0);
  const spin = useSharedValue(0);
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    const ease = Easing.inOut(Easing.quad);
    lift.set(withRepeat(withSequence(withTiming(-10, { duration: 1500, easing: ease }), withTiming(0, { duration: 1500, easing: ease })), -1));
    spin.set(withRepeat(withTiming(360, { duration: 40000, easing: Easing.linear }), -1));
    pulse.set(withRepeat(withSequence(withTiming(1.08, { duration: 1800, easing: ease }), withTiming(0.96, { duration: 1800, easing: ease })), -1));
  }, [reduceMotion, lift, spin, pulse]);
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.get() }] }));
  const raysStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get()}deg` }] }));
  const haloStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.get() }] }));

  // Cat and stage names come from src/data — translated when shown.
  const catName = tr(cat.name);
  const stageName = (stage: CatStage["id"]) => tr(cat.stageName(stage));

  const close = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"));
  const choose = (stage: CatStage["id"]) => {
    playSound(stage > reachedStage ? "pop" : "tap");
    setPeek(stage === reachedStage || stage === peek ? null : stage);
  };

  return (
    <View style={styles.root}>
      <Animated.View key={shown} entering={reduceMotion ? undefined : FadeIn.duration(400)} style={StyleSheet.absoluteFill}>
        <LinearGradient colors={SKIES[shown]} locations={[0, 0.45, 0.85]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.topBar}>
          <Pressable onPress={close} style={({ pressed }) => [styles.close, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={tr("Закрыть")}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <View style={styles.levelPill}>
            <AppText variant="bodySm" weight="extrabold" color={colors.onPrimary}>
              {tr("Ранг {n} из {total}", { n: rank.level, total: RANKS.length })}
            </AppText>
          </View>
          <View style={styles.close} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.hero, { height: artSize + 48 }]} onLayout={(e) => setHeroWidth(e.nativeEvent.layout.width)}>
            {/* The rays fade out before the hero's edges, so its box never shows. */}
            <Animated.View style={[styles.rays, { width: artSize + 48, height: artSize + 48 }, raysStyle]}>
              <Svg width="100%" height="100%" viewBox="0 0 200 200">
                <Defs>
                  <RadialGradient id="rayFade" cx="100" cy="100" r="100" gradientUnits="userSpaceOnUse">
                    <Stop offset="0.25" stopColor="#FFFFFF" stopOpacity={shownLocked ? 0.25 : 0.6} />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Path d={RAYS} fill="url(#rayFade)" />
              </Svg>
            </Animated.View>
            <Animated.View style={[styles.halo, { width: artSize * 0.9, height: artSize * 0.9, borderRadius: artSize }, haloStyle]} />
            {!shownLocked &&
              SPARKLES.map(({ size, color, delay, ...position }, i) => <Sparkle key={i} size={size} color={color} delay={delay} style={position} />)}
            <Animated.View key={shown} entering={reduceMotion ? undefined : ZoomIn.springify().damping(13)} style={floatStyle}>
              <ArtImage
                id={cat.art(shown)}
                size={artSize}
                muted={shownLocked}
                label={shownLocked ? tr("{cat}: {stage} — пока секрет", { cat: catName, stage: stageName(shown) }) : `${catName} — ${stageName(shown).toLowerCase()}`}
              />
            </Animated.View>
            {shownLocked && (
              <View style={styles.mystery} accessible={false}>
                <Text style={styles.mysteryMark}>?</Text>
              </View>
            )}
          </View>

          <View style={styles.title}>
            <Pressable onPress={() => router.push("/avatar")} style={({ pressed }) => [styles.namePill, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={tr("Твой кот — {cat}. Сменить", { cat: catName })}>
              <AppText variant="bodySm" weight="extrabold">
                {catName} · {stageName(shown).toLowerCase()}
              </AppText>
              <Ionicons name="swap-horizontal" size={14} color={colors.textSecondary} />
            </Pressable>
            {shownLocked ? (
              <AppText variant="h3" align="center" style={styles.peekText}>
                {tr("Откроется на ранге «{rank}» — ещё {n} XP", { rank: tr(unlockRank.name), n: formatNumber(Math.max(0, unlockRank.xp - totalXp)) })}
              </AppText>
            ) : (
              <Text style={styles.rankName} accessibilityRole="header">
                {tr(rank.name)}
              </Text>
            )}
          </View>

          <View style={styles.strip}>
            <AppText variant="caption" weight="extrabold" color={colors.primaryDark}>
              {tr("Эволюция: {cat}", { cat: catName })}
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripRow}>
              {CAT_STAGES.map((s) => {
                const reached = s.id <= reachedStage;
                const current = s.id === reachedStage;
                const selected = s.id === shown;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => choose(s.id)}
                    style={({ pressed }) => [styles.stage, current && styles.stageCurrent, selected && styles.stageSelected, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={reached ? stageName(s.id) : tr("{stage}, пока закрыто", { stage: stageName(s.id) })}
                  >
                    <ArtImage id={cat.art(s.id)} size={64} muted={!reached} />
                    <AppText variant="caption" weight="extrabold" align="center" numberOfLines={2} color={reached ? colors.text : colors.textMuted}>
                      {reached ? stageName(s.id) : "???"}
                    </AppText>
                    {current ? (
                      <View style={styles.nowBadge}>
                        <AppText variant="caption" weight="extrabold" color={colors.onPrimary}>
                          {tr("Сейчас")}
                        </AppText>
                      </View>
                    ) : (
                      <Ionicons name={reached ? "checkmark-circle" : "lock-closed"} size={16} color={reached ? colors.green : colors.textMuted} />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(150).duration(350)} style={styles.card}>
            <View style={styles.xpRow}>
              <Text style={styles.xpValue}>{formatNumber(totalXp)} XP</Text>
              {next && (
                <AppText variant="bodySm" weight="bold" color={colors.textSecondary}>
                  {tr("цель — {n} XP", { n: formatNumber(next.xp) })}
                </AppText>
              )}
            </View>
            <ProgressBar progress={progress} height={14} trackColor={colors.primarySoft} />
            <AppText variant="body" weight="bold">
              {next ? tr("Ещё {n} XP до ранга «{rank}»", { n: formatNumber(left), rank: tr(next.name) }) : tr("Высший ранг — ты легенда IT! 🏆")}
            </AppText>
          </Animated.View>

          {evolution && (
            <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(250).duration(350)} style={[styles.card, styles.evolution]}>
              <ArtImage id={cat.art(evolution.stage)} size={76} muted label={tr("Следующий облик: {stage}", { stage: stageName(evolution.stage) })} />
              <View style={styles.flex}>
                <AppText variant="caption" weight="extrabold" color={colors.primaryDark}>
                  {tr("Следующая прокачка")}
                </AppText>
                <AppText variant="h4" weight="extrabold">
                  {tr("{cat} станет: {stage}", { cat: catName, stage: stageName(evolution.stage).toLowerCase() })}
                </AppText>
                <AppText variant="bodySm" color={colors.textSecondary}>
                  {tr("На ранге «{rank}» — ещё {n} XP", { rank: tr(evolution.name), n: formatNumber(evolution.xp - totalXp) })}
                </AppText>
              </View>
            </Animated.View>
          )}

          <AppText variant="h4" weight="extrabold">
            {tr("Как прокачать: {cat}", { cat: catName })}
          </AppText>
          <View style={styles.ways}>
            {ways().map((w) => (
              <View key={w.title} style={styles.way}>
                <View style={styles.wayIcon}>
                  <Ionicons name={w.icon} size={22} color={colors.primaryDark} />
                </View>
                <AppText variant="bodySm" weight="bold" align="center">
                  {w.title}
                </AppText>
                <AppText variant="bodySm" weight="extrabold" color={colors.xp} align="center">
                  {w.xp}
                </AppText>
              </View>
            ))}
          </View>
          <AppText variant="bodySm" color={colors.textSecondary}>
            {tr("Урок без единой ошибки — ещё +{n} XP сверху.", { n: XP_REWARDS.perfectBonus })}
          </AppText>

          <Button title={tr("Прокачать")} icon="flash" iconPosition="left" onPress={() => router.navigate("/(tabs)")} />

          <AppText variant="h4" weight="extrabold" style={styles.allTitle}>
            {tr("Все ранги")}
          </AppText>
          {RANKS.map((r) => {
            const reached = totalXp >= r.xp;
            const current = r.level === rank.level;
            return (
              <View key={r.level} style={[styles.row, current && styles.rowCurrent]}>
                <ArtImage id={cat.art(r.stage)} size={52} muted={!reached} label={stageName(r.stage)} />
                <View style={styles.flex}>
                  <AppText variant="h4" weight="extrabold" color={reached ? colors.text : colors.textSecondary}>
                    {r.level}. {tr(r.name)}
                  </AppText>
                  <AppText variant="bodySm" color={colors.textSecondary}>
                    {tr("{stage}, от {n} XP", { stage: stageName(r.stage), n: formatNumber(r.xp) })}
                  </AppText>
                </View>
                {current ? (
                  <View style={styles.badge}>
                    <AppText variant="caption" weight="extrabold" color={colors.onPrimary}>
                      {tr("Сейчас")}
                    </AppText>
                  </View>
                ) : (
                  !reached && <Ionicons name="lock-closed" size={18} color={colors.textMuted} accessibilityLabel={tr("Ещё закрыт")} />
                )}
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: "hidden",
  },
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  levelPill: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.ink,
    paddingHorizontal: 14,
    paddingVertical: 6,
    boxShadow: `0px 3px 0px ${clay.lipColor[colors.primary] ?? colors.ink}`,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 36,
    gap: 14,
  },
  // No overflow: hidden here — it would cut the halo's glow into a visible box. The rays and
  // sparkles fit inside the hero, and the root clips everything else.
  hero: {
    alignItems: "center",
    justifyContent: "center",
  },
  rays: {
    position: "absolute",
  },
  halo: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.7)",
    boxShadow: "0px 0px 70px rgba(255, 255, 255, 0.9)",
  },
  sparkle: {
    position: "absolute",
  },
  mystery: {
    position: "absolute",
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 2.5,
    borderColor: colors.ink,
    boxShadow: `0px 4px 0px ${colors.ink}`,
  },
  mysteryMark: {
    fontFamily: fonts.black,
    fontSize: 40,
    lineHeight: 48,
    color: colors.primaryDeep,
  },
  title: {
    alignItems: "center",
    gap: 6,
    marginTop: -10,
  },
  namePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  rankName: {
    fontFamily: fonts.black,
    fontSize: 44,
    lineHeight: 52,
    color: colors.primaryDeep,
    textAlign: "center",
  },
  peekText: {
    paddingHorizontal: 8,
  },
  strip: {
    gap: 8,
  },
  stripRow: {
    gap: 10,
    paddingVertical: 4,
    paddingRight: 4,
  },
  stage: {
    width: 96,
    alignItems: "center",
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    ...shadows.card,
  },
  stageCurrent: {
    borderColor: colors.primary,
    borderWidth: 2.5,
    backgroundColor: colors.primaryTint,
  },
  stageSelected: {
    borderColor: colors.ink,
    borderWidth: 2.5,
    boxShadow: `0px 4px 0px ${colors.ink}`,
  },
  nowBadge: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  card: {
    gap: 10,
    padding: 16,
    borderRadius: radius.xxl,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    ...shadows.card,
  },
  xpRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  xpValue: {
    fontFamily: fonts.black,
    fontSize: 28,
    lineHeight: 34,
    color: colors.xp,
  },
  evolution: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.primaryTint,
  },
  ways: {
    flexDirection: "row",
    gap: 10,
  },
  way: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    ...shadows.card,
  },
  wayIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryTint,
  },
  allTitle: {
    marginTop: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 10,
  },
  rowCurrent: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primaryTint,
  },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
