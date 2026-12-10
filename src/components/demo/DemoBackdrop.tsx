import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

// Яркий фон демо: градиент шага (плавно сменяется) и медленно плавающие пятна света.

export type DemoGradient = readonly [string, string, string];

function Blob({ size, top, left, color, duration, drift }: { size: number; top: string; left: string; color: string; duration: number; drift: number }) {
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    t.set(withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [t, duration, reduceMotion]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: t.value * drift }, { translateY: -t.value * drift * 0.7 }, { scale: 1 + t.value * 0.15 }],
  }));
  return (
    <Animated.View
      style={[
        styles.blob,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color, top: top as `${number}%`, left: left as `${number}%` },
        style,
      ]}
    />
  );
}

export function DemoBackdrop({ colors, step }: { colors: DemoGradient; step: string }) {
  return (
    <View style={styles.wrap}>
      {/* A new gradient fades in over the old one when the step changes. */}
      <Animated.View key={step} entering={FadeIn.duration(600)} style={StyleSheet.absoluteFill}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Blob size={260} top="-8%" left="-20%" color="rgba(255,255,255,0.18)" duration={7000} drift={40} />
      <Blob size={180} top="30%" left="70%" color="rgba(255,255,255,0.14)" duration={9000} drift={-50} />
      <Blob size={220} top="72%" left="-10%" color="rgba(255,255,255,0.12)" duration={8000} drift={60} />
      <Blob size={120} top="12%" left="62%" color="rgba(255,236,150,0.22)" duration={6000} drift={30} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    pointerEvents: "none",
  },
  blob: {
    position: "absolute",
  },
});
