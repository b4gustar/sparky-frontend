import { LinearGradient } from "expo-linear-gradient";
import { type ReactNode, useEffect, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Defs,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";

import { AppText } from "@/components/AppText";
import { colors, radius, sticker } from "@/constants/theme";
import { tr } from "@/i18n/ui";

// The frame of every full-screen celebration: a bright gradient, slowly turning rays of light,
// the hero in the middle and the buttons at the bottom. A tap anywhere closes it. With
// «reduce motion» nothing moves — the same picture stands still.

export type CelebrationGradient = readonly [string, string, string];

/** A number that counts up from `from` to `target` after `delay` ms (instantly with reduced motion). */
export function useCountUp(
  target: number,
  {
    duration = 900,
    delay = 0,
    from = 0,
  }: { duration?: number; delay?: number; from?: number } = {},
) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(from);
  useEffect(() => {
    if (reduceMotion) return;
    let raf = 0;
    const timer = setTimeout(() => {
      const began = Date.now();
      const tick = () => {
        const p = Math.min(1, (Date.now() - began) / duration);
        setValue(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [target, duration, delay, from, reduceMotion]);
  return reduceMotion ? target : value;
}

/** Sunburst behind the hero, slowly turning. */
function Rays({ size, color }: { size: number; color: string }) {
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    turn.set(
      withRepeat(
        withTiming(1, { duration: 24000, easing: Easing.linear }),
        -1,
        false,
      ),
    );
  }, [turn, reduceMotion]);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value * 360}deg` }],
  }));
  const count = 16;
  const wedges = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const b = a + Math.PI / count;
    return `M0 0 L${Math.cos(a) * 100} ${Math.sin(a) * 100} L${Math.cos(b) * 100} ${Math.sin(b) * 100} Z`;
  });
  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="-100 -100 200 200">
        {wedges.map((d) => (
          <Path key={d} d={d} fill={color} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** A soft round glow that breathes. */
export function Glow({
  size,
  color = "#FFF6C2",
  pulse = true,
}: {
  size: number;
  color?: string;
  pulse?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !pulse) return;
    scale.set(
      withRepeat(
        withSequence(
          withTiming(1.12, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, [scale, reduceMotion, pulse]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const id = `glow-${color.replace("#", "")}`;
  return (
    <Animated.View
      style={[
        styles.glow,
        {
          width: size,
          height: size,
          marginLeft: -size / 2,
          marginTop: -size / 2,
        },
        style,
      ]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.95} />
            <Stop offset="0.45" stopColor={color} stopOpacity={0.5} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** The white ink sticker with the texts of a celebration. */
export function CelebrationCard({
  children,
  delay = 350,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeInUp.delay(delay).duration(380)}
      style={styles.card}
    >
      {children}
    </Animated.View>
  );
}

/** A small ink chip above the title: «НОВЫЙ РАНГ!», «СЕРИЯ ДНЕЙ». */
export function CelebrationChip({
  text,
  fill = colors.warning,
}: {
  text: string;
  fill?: string;
}) {
  return (
    <View style={[styles.chip, { backgroundColor: fill }]}>
      <AppText variant="caption" weight="black" color={colors.ink}>
        {text}
      </AppText>
    </View>
  );
}

interface CelebrationShellProps {
  gradient: CelebrationGradient;
  /** The hero (flame, cat, coins): centered over the rays. */
  hero: ReactNode;
  /** Height of the hero area. */
  heroHeight: number;
  /** Texts under the hero. */
  children?: ReactNode;
  /** Buttons at the bottom. */
  footer?: ReactNode;
  /** Layers over the whole screen (coins in flight, flash, confetti). */
  overlay?: ReactNode;
  /** Layers at the top of the screen (the Спарки counter). */
  header?: ReactNode;
  onDismiss: () => void;
  /** True while the celebration fades away (the next one comes after it). */
  leaving?: boolean;
  label: string;
  rayColor?: string;
  testID?: string;
}

export function CelebrationShell({
  gradient,
  hero,
  heroHeight,
  children,
  footer,
  overlay,
  header,
  onDismiss,
  leaving = false,
  label,
  rayColor = "rgba(255,255,255,0.16)",
  testID,
}: CelebrationShellProps) {
  const { width, height } = useWindowDimensions();
  const fade = useSharedValue(1);
  useEffect(() => {
    if (leaving) fade.set(withTiming(0, { duration: 200 }));
  }, [leaving, fade]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const insets = useSafeAreaInsets();
  const raySize = Math.hypot(width, height) * 1.15;
  return (
    <Animated.View
      entering={FadeIn.duration(260)}
      style={[styles.root, leaving && styles.passive]}
      testID={testID}
    >
      <Animated.View style={[styles.fill, fadeStyle]}>
        {/* The whole background is the «close» button; the content above lets taps through to it. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={tr("Нажми, чтобы продолжить")}
        >
          <LinearGradient
            colors={gradient}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.decor, styles.center]}>
            <View style={{ marginTop: -height * 0.12 }}>
              <Rays size={raySize} color={rayColor} />
            </View>
          </View>
        </Pressable>
        <View
          style={[
            styles.content,
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 },
          ]}
        >
          <View style={styles.passive}>{header}</View>
          <View style={[styles.middle, styles.passive]}>
            <View style={[styles.hero, { height: heroHeight }]}>{hero}</View>
            {children}
          </View>
          <View style={styles.footer}>
            {footer}
            <AppText
              variant="caption"
              weight="bold"
              align="center"
              color={colors.ink}
              style={styles.hint}
            >
              {tr("Нажми в любом месте, чтобы продолжить")}
            </AppText>
          </View>
        </View>
        <View style={styles.decor}>{overlay}</View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    overflow: "hidden",
  },
  fill: {
    flex: 1,
  },
  passive: {
    pointerEvents: "none",
  },
  decor: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    pointerEvents: "none",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    pointerEvents: "box-none",
    paddingHorizontal: 20,
    justifyContent: "space-between",
    alignItems: "center",
  },
  middle: {
    alignSelf: "stretch",
    alignItems: "center",
    gap: 14,
    maxWidth: 440,
    width: "100%",
  },
  hero: {
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
  },
  glow: {
    position: "absolute",
    top: "50%",
    left: "50%",
    pointerEvents: "none",
  },
  footer: {
    pointerEvents: "box-none",
    alignSelf: "stretch",
    maxWidth: 440,
    width: "100%",
    marginHorizontal: "auto",
    gap: 10,
  },
  card: {
    alignSelf: "stretch",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: radius.xxl,
    paddingHorizontal: 18,
    paddingVertical: 16,
    ...sticker(5),
  },
  chip: {
    marginTop: -30,
    marginBottom: 2,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 5,
    ...sticker(3),
  },
  hint: {
    pointerEvents: "none",
    opacity: 0.65,
  },
});
