import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { colors } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import type { DemoEvent } from "@/lib/demo";

// Минутный ролик перед демо (public/demo/sparky-promo.mp4, рендерит video/ на Remotion).
// Звук в браузере разрешён только после нажатия — поэтому сначала большая кнопка «Смотреть».

export const PROMO_VIDEO = "/demo/sparky-promo.mp4";
export const PROMO_POSTER = "/demo/sparky-promo.jpg";

const QUARTERS = [25, 50, 75] as const;

/** `onEvent` — watch-through for the admin's analytics: video_25/50/75/100 and video_skip. */
export function DemoVideo({ onDone, onEvent }: { onDone: () => void; onEvent?: (event: DemoEvent, meta?: Record<string, number>) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  /** Share of the video watched, 0…100. */
  const watched = () => {
    const video = ref.current;
    return video && video.duration > 0 ? Math.round((video.currentTime / video.duration) * 100) : 0;
  };
  const progress = () => {
    const pct = watched();
    for (const q of QUARTERS) if (pct >= q) onEvent?.(`video_${q}`);
  };
  const ended = () => {
    onEvent?.("video_100");
    onDone();
  };
  const skip = () => {
    onEvent?.("video_skip", { at: watched() });
    onDone();
  };

  const play = () => {
    setStarted(true);
    ref.current?.play().catch(() => setFailed(true));
  };

  return (
    <View style={styles.wrap}>
      <video
        ref={ref}
        src={PROMO_VIDEO}
        poster={PROMO_POSTER}
        playsInline
        preload="auto"
        controls={started && !failed}
        onTimeUpdate={progress}
        onEnded={ended}
        onError={() => setFailed(true)}
        style={{ width: "100%", height: "100%", objectFit: "contain", backgroundColor: "#000" }}
      />

      {!started && !failed && (
        <Pressable onPress={play} style={styles.overlay} accessibilityRole="button" accessibilityLabel={tr("Смотреть видео")}>
          <View style={styles.playBig}>
            <Ionicons name="play" size={46} color={colors.onPrimary} />
          </View>
          <View style={styles.playLabel}>
            <AppText variant="h3" weight="black" color={colors.white} align="center">
              {tr("Смотреть видео")}
            </AppText>
            <AppText variant="body" color="rgba(255,255,255,0.85)" align="center">
              {tr("1 минута со звуком")}
            </AppText>
          </View>
        </Pressable>
      )}

      {failed && (
        <View style={styles.overlay}>
          <AppText variant="h3" weight="black" color={colors.white} align="center">
            {tr("Видео не загрузилось")}
          </AppText>
          <Pressable onPress={onDone} style={styles.playBig} accessibilityRole="button" accessibilityLabel={tr("Продолжить демо")}>
            <Ionicons name="arrow-forward" size={40} color={colors.onPrimary} />
          </Pressable>
        </View>
      )}

      <Pressable onPress={skip} style={styles.skip} hitSlop={10} accessibilityRole="button" accessibilityLabel={tr("Пропустить видео")}>
        <AppText variant="body" weight="extrabold" color={colors.white}>
          {tr("Пропустить")}
        </AppText>
        <Ionicons name="play-skip-forward" size={16} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: "#000",
    overflow: "hidden",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    backgroundColor: "rgba(21, 23, 29, 0.35)",
  },
  playBig: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 6,
    boxShadow: "0px 7px 0px #D46F00, 0px 16px 40px rgba(255, 138, 0, 0.55)",
  },
  playLabel: {
    gap: 2,
  },
  skip: {
    position: "absolute",
    top: 16,
    right: 16,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: "rgba(21, 23, 29, 0.55)",
  },
});
