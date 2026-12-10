import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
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

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { SparkCoin } from "@/components/illustrations/Rewards";
import { colors, fonts, radius, sticker } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { formatNumber, formatSparks, sparksWord } from "@/lib/sparks";
import { playSound } from "@/lib/sound";
import { useWalletStore } from "@/store/walletStore";

import { CelebrationCard, CelebrationChip, CelebrationShell, Glow, useCountUp } from "./CelebrationShell";

// Спарки earned: Sparky with a coin, coins fly up into the clay counter at the top, the counter
// bounces with every coin and counts up to the sum. Closes by itself after a few seconds.

export interface SparksLine {
  label: string;
  amount: number;
}

const HERO = 230;
/** From the hero's center to the counter's center (the counter sits at the top of the screen). */
const START = 500;
const STAGGER = 110;
const FLIGHT = 750;
const AUTO_CLOSE = 4800;

function FlyingCoin({ index, start, rise }: { index: number; start: number; rise: number }) {
  const [coin] = useState(() => ({
    side: (index % 2 === 0 ? 1 : -1) * (40 + Math.random() * 90),
    size: 30 + Math.random() * 12,
    spin: 360 + Math.random() * 360,
  }));
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(START + index * STAGGER, withTiming(1, { duration: FLIGHT, easing: Easing.in(Easing.quad) })));
  }, [p, index]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value === 0 ? 0 : p.value > 0.94 ? 0 : 1,
    transform: [
      { translateX: Math.sin(p.value * Math.PI) * coin.side },
      { translateY: -p.value * rise },
      { rotateY: `${p.value * coin.spin}deg` },
      { scale: 1.1 - p.value * 0.45 },
    ],
  }));
  return (
    <Animated.View style={[styles.coin, { top: start - coin.size / 2, marginLeft: -coin.size / 2 }, style]}>
      <SparkCoin size={coin.size} />
    </Animated.View>
  );
}

export function SparksCelebration({ lines, onDone, leaving }: { lines: SparksLine[]; onDone: () => void; leaving?: boolean }) {
  const reduceMotion = useReducedMotion();
  const balance = useWalletStore((s) => s.balance);
  const accessory = useWalletStore((s) => s.accessory);
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  const coins = Math.max(6, Math.min(14, Math.round(total / 12)));
  const firstHit = START + FLIGHT;
  const lastHit = START + (coins - 1) * STAGGER + FLIGHT;
  const shown = useCountUp(total, { delay: firstHit - 80, duration: lastHit - firstHit + 120 });
  // Where the coins start (Sparky) and how high they fly (to the counter), measured on screen.
  const [path, setPath] = useState<{ start: number; rise: number } | null>(null);
  const counterRef = useRef<View>(null);
  const heroRef = useRef<View>(null);
  const anchorRef = useRef<View>(null);
  const measure = () => {
    const y = (ref: RefObject<View | null>) =>
      new Promise<{ top: number; height: number } | null>((resolve) => {
        if (!ref.current) return resolve(null);
        ref.current.measureInWindow((_x, top, _w, height) => resolve({ top, height }));
      });
    void Promise.all([y(counterRef), y(heroRef), y(anchorRef)]).then(([counter, hero, anchor]) => {
      if (!counter || !hero || !anchor || hero.height === 0) return;
      const from = hero.top + hero.height / 2;
      setPath({ start: from - anchor.top, rise: from - (counter.top + counter.height / 2) });
    });
  };
  const bump = useSharedValue(1);

  // Closing must not restart the coins: the effect below runs once.
  const autoClose = useEffectEvent(() => onDone());
  useEffect(() => {
    if (reduceMotion) {
      playSound("coin");
      const close = setTimeout(autoClose, AUTO_CLOSE);
      return () => clearTimeout(close);
    }
    // The counter bounces with every coin that lands in it.
    const land = withSequence(withTiming(1.14, { duration: STAGGER / 2 }), withTiming(1, { duration: STAGGER / 2 }));
    bump.set(withDelay(firstHit - 60, withRepeat(land, coins, false)));
    const timers = [
      setTimeout(() => playSound("coin"), firstHit - 40),
      setTimeout(() => playSound("coin"), lastHit - 40),
      setTimeout(autoClose, AUTO_CLOSE),
    ];
    return () => timers.forEach(clearTimeout);
  }, [reduceMotion, bump, coins, firstHit, lastHit]);

  const counterStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  return (
    <CelebrationShell
      gradient={["#2EE59D", "#00B89C", "#2F7BE0"]}
      rayColor="rgba(255,255,255,0.15)"
      leaving={leaving}
      onDismiss={onDone}
      label={tr("Получено {sparks}. Закрыть", { sparks: formatSparks(total) })}
      heroHeight={HERO}
      testID="celebrate-sparks"
      header={
        <Animated.View ref={counterRef} style={[styles.counter, counterStyle]} onLayout={measure}>
          <SparkCoin size={40} />
          <View>
            <Text style={styles.counterValue}>+{formatNumber(shown)}</Text>
            <AppText variant="caption" weight="extrabold" color={colors.onPrimary}>
              {sparksWord(total)}
            </AppText>
          </View>
        </Animated.View>
      }
      hero={
        <View ref={heroRef} style={styles.hero} onLayout={measure}>
          <Glow size={320} color="#FFF3B0" />
          <Animated.View entering={reduceMotion ? undefined : BounceIn.duration(650)}>
            <Mascot size={200} pose="coin" skin={accessory} />
          </Animated.View>
        </View>
      }
      overlay={
        reduceMotion ? null : (
          <View ref={anchorRef} style={styles.anchor} onLayout={measure}>
            {path && Array.from({ length: coins }).map((_, i) => <FlyingCoin key={i} index={i} start={path.start} rise={path.rise} />)}
          </View>
        )
      }
      footer={<Button title={tr("Забрать!")} variant="white" onPress={onDone} testID="celebrate-sparks-ok" />}
    >
      <CelebrationCard delay={300}>
        <CelebrationChip text={tr("💰 СПАРКИ ТВОИ!")} />
        {lines.map((line) => (
          <View key={line.label} style={styles.line}>
            <AppText weight="bold" color={colors.text} style={styles.flex}>
              {line.label}
            </AppText>
            <AppText weight="black" color={colors.primaryDark}>
              +{formatSparks(line.amount)}
            </AppText>
          </View>
        ))}
        <AppText variant="caption" weight="bold" color={colors.textSecondary}>
          {tr("На балансе: {sparks}", { sparks: formatSparks(balance) })}
        </AppText>
      </CelebrationCard>
    </CelebrationShell>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  counter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.warning,
    borderRadius: radius.pill,
    paddingLeft: 10,
    paddingRight: 22,
    paddingVertical: 8,
    ...sticker(5),
  },
  counterValue: {
    fontFamily: fonts.displayBlack,
    fontSize: 30,
    lineHeight: 36,
    color: colors.onPrimary,
    fontVariant: ["tabular-nums"],
  },
  anchor: {
    ...StyleSheet.absoluteFill,
    pointerEvents: "none",
  },
  hero: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  coin: {
    position: "absolute",
    left: "50%",
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    gap: 8,
  },
});
