import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  BounceIn,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Flame, Sparkle } from "@/components/illustrations/Rewards";
import { colors, fonts, radius, sticker } from "@/constants/theme";
import { tr, trPlural } from "@/i18n/ui";
import { playSound } from "@/lib/sound";

import { CelebrationCard, CelebrationChip, CelebrationShell, Glow, useCountUp } from "./CelebrationShell";

// The streak milestone: a big living flame, sparks rising from it and the number of days
// counting up — on the first fire and on days 7, 14, 30, 50, 100, 200…

const HERO = 300;
const SPARK_COLORS = ["#FFF3B0", "#FFE27A", "#FFFFFF", "#FFCB00"];

function phrase(streak: number): string {
  if (streak === 1) return tr("Первый огонёк зажёгся! Приходи завтра — и он разгорится сильнее.");
  if (streak === 7) return tr("Целая неделя без пропусков! Огонь уже не потушить.");
  if (streak === 14) return tr("Две недели подряд — ты в ударе!");
  if (streak === 30) return tr("Месяц каждый день! Это уже привычка чемпиона.");
  if (streak === 50) return tr("50 дней подряд! Твой огонь видно из космоса.");
  return tr("{n} дней подряд! Ты легенда серий — так держать!", { n: streak });
}

/** A spark that rises from the flame and fades, again and again. */
function RisingSpark({ index }: { index: number }) {
  const [spark] = useState(() => ({
    x: (Math.random() - 0.5) * 150,
    drift: (Math.random() - 0.5) * 60,
    rise: 150 + Math.random() * 110,
    size: 5 + Math.random() * 7,
    delay: Math.random() * 1400,
    duration: 1300 + Math.random() * 900,
    star: index % 3 === 0,
    color: SPARK_COLORS[index % SPARK_COLORS.length],
  }));
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(spark.delay, withRepeat(withTiming(1, { duration: spark.duration, easing: Easing.out(Easing.quad) }), -1, false)));
  }, [p, spark]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value < 0.15 ? p.value / 0.15 : 1 - (p.value - 0.15) / 0.85,
    transform: [
      { translateX: spark.x + Math.sin(p.value * 5) * 10 + spark.drift * p.value },
      { translateY: -p.value * spark.rise },
      { scale: 1 - p.value * 0.5 },
    ],
  }));
  const s = spark.size * 2;
  return (
    <Animated.View style={[styles.spark, style]}>
      {spark.star ? (
        <Svg width={s * 2} height={s * 2}>
          <Sparkle x={s} y={s} r={s} color={spark.color} />
        </Svg>
      ) : (
        <View style={{ width: spark.size, height: spark.size, borderRadius: spark.size, backgroundColor: spark.color }} />
      )}
    </Animated.View>
  );
}

/** The flame: pops in, then flickers (stretches up and sways) forever. */
function LivingFlame({ size }: { size: number }) {
  const reduceMotion = useReducedMotion();
  const flicker = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    flicker.set(withRepeat(withSequence(withTiming(1, { duration: 380, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 420, easing: Easing.inOut(Easing.sin) })), -1, false));
  }, [flicker, reduceMotion]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { scaleY: 1 + flicker.value * 0.07 },
      { scaleX: 1 - flicker.value * 0.04 },
      { rotate: `${(flicker.value - 0.5) * 4}deg` },
    ],
  }));
  return (
    <Animated.View entering={reduceMotion ? undefined : BounceIn.duration(650)}>
      <Animated.View style={[styles.flame, style]}>
        <Flame size={size} />
      </Animated.View>
    </Animated.View>
  );
}

export function StreakCelebration({ streak, onDone, leaving }: { streak: number; onDone: () => void; leaving?: boolean }) {
  const reduceMotion = useReducedMotion();
  const shown = useCountUp(streak, { duration: Math.min(1400, 500 + streak * 20), delay: 450, from: Math.max(0, streak - 30) });

  useEffect(() => {
    const id = setTimeout(() => playSound("streak"), 250);
    return () => clearTimeout(id);
  }, []);

  const days = trPlural(streak, ["день подряд", "дня подряд", "дней подряд"]);
  return (
    <CelebrationShell
      gradient={["#3D1206", "#A8320A", "#FF8A00"]}
      rayColor="rgba(255,196,92,0.13)"
      leaving={leaving}
      onDismiss={onDone}
      label={tr("Серия {n} {days}. Закрыть", { n: streak, days })}
      heroHeight={HERO}
      testID="celebrate-streak"
      hero={
        <>
          <Glow size={340} color="#FFF3B0" />
          {!reduceMotion && Array.from({ length: 16 }).map((_, i) => <RisingSpark key={i} index={i} />)}
          <LivingFlame size={210} />
          <Animated.View entering={reduceMotion ? undefined : BounceIn.delay(350).duration(700)} style={styles.badge}>
            <Text style={styles.number} accessibilityElementsHidden importantForAccessibility="no">
              {shown}
            </Text>
          </Animated.View>
        </>
      }
      footer={<Button title={streak === 1 ? tr("Зажигаем!") : tr("Так держать!")} variant="white" onPress={onDone} testID="celebrate-streak-ok" />}
    >
      <CelebrationCard delay={600}>
        <CelebrationChip text={streak === 1 ? tr("🔥 ПЕРВЫЙ ОГОНЁК") : tr("🔥 СЕРИЯ ДНЕЙ")} />
        <AppText variant="h1" align="center" color={colors.streak}>
          {`${streak} ${days}`}
        </AppText>
        <AppText variant="bodyLg" weight="semibold" align="center" color={colors.text}>
          {phrase(streak)}
        </AppText>
      </CelebrationCard>
    </CelebrationShell>
  );
}

const styles = StyleSheet.create({
  flame: {
    transformOrigin: "bottom",
  },
  spark: {
    position: "absolute",
    bottom: 80,
    left: "50%",
    pointerEvents: "none",
  },
  badge: {
    position: "absolute",
    bottom: 22,
    minWidth: 92,
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 2,
    ...sticker(5),
  },
  number: {
    fontFamily: fonts.displayBlack,
    fontSize: 48,
    lineHeight: 60,
    color: colors.streak,
    fontVariant: ["tabular-nums"],
  },
});
