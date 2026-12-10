import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Confetti } from "@/components/demo/Celebrations";
import { ArtImage } from "@/components/illustrations/Art";
import { colors } from "@/constants/theme";
import { type Rank } from "@/data/ranks";
import { tr } from "@/i18n/ui";
import { useMyCat } from "@/lib/myCat";
import { playSound } from "@/lib/sound";

import { CelebrationCard, CelebrationChip, CelebrationShell, Glow } from "./CelebrationShell";

// Rank-up: the student's own cat charges up, a flash of light — and out steps the next stage
// (when the rank brings a new stage), or the same cat jumps with joy under the new rank name.

const DURATION = 2400;
/** Where in the timeline (0…1) the flash happens. */
const FLASH = 0.46;
const HERO = 280;
const CAT = 230;

export function RankUpCelebration({ from, to, onDone, leaving }: { from: Rank; to: Rank; onDone: () => void; leaving?: boolean }) {
  const reduceMotion = useReducedMotion();
  const cat = useMyCat();
  const evolves = to.stage !== from.stage;
  const t = useSharedValue(reduceMotion ? 1 : 0);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    t.set(withTiming(1, { duration: DURATION, easing: Easing.linear }));
    const id = setTimeout(() => {
      playSound("unlock");
      setBurst(1);
    }, DURATION * FLASH);
    return () => clearTimeout(id);
  }, [t, reduceMotion]);

  // The old cat: grows and trembles while the light gathers, then dissolves in the flash.
  const oldStyle = useAnimatedStyle(() => {
    const charge = Math.min(1, t.value / FLASH);
    if (!evolves) {
      return {
        transform: [
          { scale: interpolate(t.value, [0, FLASH - 0.04, FLASH + 0.04, FLASH + 0.16, FLASH + 0.26], [1, 0.9, 1.18, 0.96, 1], "clamp") },
          { translateY: interpolate(t.value, [FLASH - 0.04, FLASH + 0.06, FLASH + 0.18], [0, -36, 0], "clamp") },
        ],
      };
    }
    return {
      opacity: t.value < FLASH ? 1 : 0,
      transform: [
        { scale: 1 + charge * 0.12 },
        { rotate: `${Math.sin(t.value * 90) * charge * charge * 7}deg` },
      ],
    };
  });

  // The new cat pops out of the light.
  const newStyle = useAnimatedStyle(() => ({
    opacity: t.value < FLASH ? 0 : 1,
    transform: [{ scale: interpolate(t.value, [FLASH, FLASH + 0.12, FLASH + 0.22], [0.3, 1.14, 1], "clamp") }],
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [FLASH - 0.08, FLASH, FLASH + 0.18], [0, 0.95, 0], "clamp"),
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [FLASH, FLASH + 0.3], [0.9, 0], "clamp"),
    transform: [{ scale: interpolate(t.value, [FLASH, FLASH + 0.3], [0.3, 2.8], "clamp") }],
  }));

  // The light gathers around the cat before the flash.
  const chargeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, FLASH, FLASH + 0.1], [0.3, 1, 0.55], "clamp"),
    transform: [{ scale: interpolate(t.value, [0, FLASH, FLASH + 0.12], [0.6, 1.25, 1], "clamp") }],
  }));

  const close = () => onDone();
  const openRanks = () => {
    onDone();
    router.push("/ranks");
  };

  const stageName = tr(cat.stageName(to.stage));
  return (
    <CelebrationShell
      gradient={["#7B61FF", "#C15CFF", "#FF5E8A"]}
      rayColor="rgba(255,255,255,0.14)"
      leaving={leaving}
      onDismiss={close}
      label={tr("Новый ранг: {rank}. Закрыть", { rank: tr(to.name) })}
      heroHeight={HERO}
      testID="celebrate-rank"
      hero={
        <>
          <Animated.View style={[styles.layer, chargeStyle]}>
            <Glow size={360} color="#FFF6C2" />
          </Animated.View>
          <Animated.View style={[styles.ring, ringStyle]} />
          {!reduceMotion && (
            <Animated.View style={[styles.cat, oldStyle]}>
              <ArtImage id={cat.art(from.stage)} size={CAT} />
            </Animated.View>
          )}
          {(evolves || reduceMotion) && (
            <Animated.View style={[styles.cat, reduceMotion ? null : newStyle]}>
              <ArtImage id={cat.art(to.stage)} size={CAT} label={`${tr(cat.name)} — ${stageName.toLowerCase()}`} />
            </Animated.View>
          )}
        </>
      }
      overlay={
        <>
          <Animated.View style={[styles.flash, flashStyle]} />
          <Confetti burst={burst} count={60} />
        </>
      }
      footer={
        <View style={styles.buttons}>
          <Button title={tr("Ура!")} onPress={close} testID="celebrate-rank-ok" />
          <Button title={tr("Все ранги")} variant="white" icon="trophy-outline" iconPosition="left" onPress={openRanks} testID="celebrate-rank-open" />
        </View>
      }
    >
      <CelebrationCard delay={reduceMotion ? 0 : DURATION * FLASH + 250}>
        <CelebrationChip text={tr("⭐ НОВЫЙ РАНГ!")} />
        <AppText variant="caption" weight="extrabold" color={colors.textSecondary}>
          {tr("Ранг {n} из 10", { n: to.level })}
        </AppText>
        <AppText variant="display" align="center" color={colors.primaryDeep}>
          {tr(to.name)}
        </AppText>
        <AppText variant="bodyLg" weight="semibold" align="center" color={colors.text}>
          {evolves
            ? tr("{cat} теперь — {stage}", { cat: tr(cat.name), stage: stageName.toLowerCase() })
            : tr("Был «{from}» — стал «{to}». Так держать!", { from: tr(from.name), to: tr(to.name) })}
        </AppText>
      </CelebrationCard>
    </CelebrationShell>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    pointerEvents: "none",
  },
  cat: {
    position: "absolute",
    width: CAT,
    height: CAT,
  },
  ring: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 10,
    borderColor: "#FFFFFF",
    pointerEvents: "none",
  },
  flash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#FFFDF2",
    pointerEvents: "none",
  },
  buttons: {
    gap: 10,
  },
});
