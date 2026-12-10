import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { SparkCoin } from "@/components/illustrations/Rewards";

// Залпы для демо: конфетти сверху и фонтан монеток из центра. Новый `burst` (число) — новый залп.
// При «уменьшить движение» ничего не летает.

const COLORS = ["#FF8A00", "#FFCB00", "#21C16B", "#4D88FF", "#FF5E8A", "#8B5CF6", "#00C2A8"];

function ConfettiPiece({ index, width, height }: { index: number; width: number; height: number }) {
  const [piece] = useState(() => ({
    x: Math.random() * width,
    sway: 20 + Math.random() * 50,
    spin: 360 + Math.random() * 720,
    delay: Math.random() * 400,
    duration: 1900 + Math.random() * 1500,
    size: 7 + Math.random() * 7,
    round: Math.random() > 0.7,
    color: COLORS[index % COLORS.length],
  }));
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withDelay(piece.delay, withTiming(1, { duration: piece.duration, easing: Easing.out(Easing.quad) })));
  }, [piece, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value < 0.75 ? 1 : (1 - progress.value) / 0.25,
    transform: [
      { translateX: piece.x + Math.sin(progress.value * 7) * piece.sway },
      { translateY: -40 + progress.value * (height + 80) },
      { rotate: `${progress.value * piece.spin}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        { width: piece.size, height: piece.round ? piece.size : piece.size * 1.7, borderRadius: piece.round ? piece.size : 2, backgroundColor: piece.color },
        style,
      ]}
    />
  );
}

/** Confetti over the whole screen; changing `burst` fires a new volley. */
export function Confetti({ burst, count = 44 }: { burst: number; count?: number }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  if (!burst || reduceMotion) return null;
  return (
    <View key={burst} style={styles.layer}>
      {Array.from({ length: count }).map((_, i) => (
        <ConfettiPiece key={i} index={i} width={Math.min(width, 520)} height={height} />
      ))}
    </View>
  );
}

function Coin({ index, total }: { index: number; total: number }) {
  const [coin] = useState(() => {
    const angle = -Math.PI / 2 + ((index / Math.max(1, total - 1)) - 0.5) * 2.4 + (Math.random() - 0.5) * 0.3;
    const power = 150 + Math.random() * 120;
    return { dx: Math.cos(angle) * power, dy: Math.sin(angle) * power, size: 26 + Math.random() * 16, delay: Math.random() * 160, spin: 180 + Math.random() * 360 };
  });
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withDelay(coin.delay, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) })));
  }, [coin, progress]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    // Up and out, then gravity pulls the coin back down.
    return {
      opacity: p < 0.8 ? 1 : (1 - p) / 0.2,
      transform: [
        { translateX: coin.dx * p },
        { translateY: coin.dy * p + 260 * p * p },
        { rotateY: `${p * coin.spin}deg` },
        { scale: 0.6 + Math.min(1, p * 4) * 0.5 },
      ],
    };
  });

  return (
    <Animated.View style={[styles.coin, style]}>
      <SparkCoin size={coin.size} />
    </Animated.View>
  );
}

/** A fountain of Спарки coins from the middle of the screen; changing `burst` fires again. */
export function CoinFountain({ burst, count = 16 }: { burst: number; count?: number }) {
  const reduceMotion = useReducedMotion();
  if (!burst || reduceMotion) return null;
  return (
    <View key={burst} style={[styles.layer, styles.center]}>
      {Array.from({ length: count }).map((_, i) => (
        <Coin key={i} index={i} total={count} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: 50,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  piece: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  coin: {
    position: "absolute",
  },
});
