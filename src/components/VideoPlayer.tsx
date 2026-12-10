import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer } from "expo-audio";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { tr } from "@/i18n/ui";
import { codeColors, colors, fonts, radius } from "@/constants/theme";
import { formatClock, VideoScript, voiceUrl } from "@/lib/video";
import { useProfileStore } from "@/store/profileStore";
import { CodeLang } from "@/types/learning";

import { AppText, needsKazakhFont } from "./AppText";
import { CodeLine } from "./CodeBlock";
import { Mascot } from "./illustrations/Mascot";

const TICK = 100;
const SPEEDS = [1, 1.5] as const;
/** How long the clock may wait for a late voice clip (slow network) before moving on. */
const MAX_VOICE_WAIT = 2500;

/** Index of the scene playing at `ms`. */
function sceneAt(script: VideoScript, ms: number): number {
  let index = 0;
  script.scenes.forEach((scene, i) => {
    if (scene.start <= ms) index = i;
  });
  return index;
}

interface VideoPlayerProps {
  script: VideoScript;
  lang: CodeLang;
}

/**
 * Plays a lesson screencast: code is typed on the screen while Sparky narrates — subtitles plus,
 * for voiced phrases, a voice-over clip (scripts/voice.mjs). The clock waits for a clip that
 * started late, so the subtitles never run ahead of the voice.
 */
export function VideoPlayer({ script, lang }: VideoPlayerProps) {
  const [elapsed, setElapsed] = useState(0);
  const [seeks, setSeeks] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [barWidth, setBarWidth] = useState(0);
  const soundOn = useProfileStore((s) => s.soundOn);
  const voice = useAudioPlayer(null);
  const elapsedRef = useRef(0);
  const clipRef = useRef<{ end: number; waited: number } | null>(null);
  const offlineRef = useRef(false);
  const ended = elapsed >= script.duration;

  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);

  useEffect(() => {
    if (!playing || ended) return;
    const timer = setInterval(() => {
      const clip = clipRef.current;
      if (clip && !offlineRef.current && elapsedRef.current >= clip.end && (voice.playing || !voice.isLoaded)) {
        if (clip.waited < MAX_VOICE_WAIT) {
          clip.waited += TICK;
          return;
        }
        // The clip never loaded (no internet): stop waiting for the voice, subtitles go on alone.
        if (!voice.isLoaded) offlineRef.current = true;
      }
      setElapsed((e) => Math.min(script.duration, e + TICK * speed));
    }, TICK);
    return () => clearInterval(timer);
  }, [playing, ended, speed, script.duration, voice]);

  const sceneIndex = sceneAt(script, elapsed);
  const scene = script.scenes[sceneIndex];
  const local = Math.min(elapsed - scene.start, scene.duration);
  const caption = [...scene.captions].reverse().find((c) => c.at <= local) ?? scene.captions[0];

  // Voice-over of the current subtitle: (re)started on a new subtitle, resume, seek or speed change.
  const clip = soundOn && playing && !ended ? caption?.voice : undefined;
  const clipMs = caption?.voiceMs ?? 0;
  const clipStart = scene.start + (caption?.at ?? 0);
  useEffect(() => {
    if (!clip) {
      clipRef.current = null;
      voice.pause();
      return;
    }
    clipRef.current = { end: clipStart + clipMs, waited: 0 };
    voice.replace({ uri: voiceUrl(clip) });
    voice.setPlaybackRate(speed);
    const offset = (elapsedRef.current - clipStart) / 1000;
    if (offset > 0.25) void voice.seekTo(offset);
    voice.play();
  }, [clip, clipStart, clipMs, speed, seeks, voice]);

  const code = scene.code ?? "";
  const typed = scene.typingDuration
    ? code.slice(0, Math.round(Math.min(1, Math.max(0, (local - scene.typingStart) / scene.typingDuration)) * code.length))
    : code;
  const typedLines = typed.split("\n");
  const talking = playing && !ended && Math.floor(elapsed / 300) % 2 === 0;

  const seek = (ms: number) => {
    setElapsed(Math.max(0, Math.min(script.duration, ms)));
    setSeeks((n) => n + 1);
  };
  const toggle = () => {
    if (ended) {
      seek(0);
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={toggle} style={styles.screen} accessibilityLabel={playing ? tr("Пауза") : tr("Смотреть")}>
        <View style={styles.bar}>
          <View style={styles.dots}>
            <View style={[styles.dot, { backgroundColor: "#FF5F57" }]} />
            <View style={[styles.dot, { backgroundColor: "#FEBC2E" }]} />
            <View style={[styles.dot, { backgroundColor: "#28C840" }]} />
          </View>
          <Text style={styles.barTitle} numberOfLines={1}>
            {scene.title}
          </Text>
          <View style={styles.rec}>
            <View style={styles.recDot} />
            <Text style={styles.recText}>{sceneIndex + 1}/{script.scenes.length}</Text>
          </View>
        </View>

        {scene.code ? (
          <View style={styles.editor}>
            {typedLines.map((line, i) => (
              <View key={i} style={styles.line}>
                <Text style={styles.lineNo}>{i + 1}</Text>
                <View style={styles.lineCode}>
                  <CodeLine line={line} lang={scene.lang ?? lang} fontSize={13} />
                  {i === typedLines.length - 1 && <View style={styles.cursor} />}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.titleCard}>
            <Text style={[styles.titleText, needsKazakhFont(scene.title) && styles.titleKazakh]}>{scene.title}</Text>
          </View>
        )}

        {!playing && !ended && (
          <View style={styles.overlay}>
            <View style={styles.bigPlay}>
              <Ionicons name="play" size={34} color={colors.onPrimary} />
            </View>
          </View>
        )}
      </Pressable>

      <View style={styles.narrator}>
        <View style={styles.avatar}>
          <Mascot size={54} pose="avatar" style={talking && styles.talking} />
        </View>
        <View style={styles.caption}>
          <AppText variant="body" weight="semibold">
            {ended ? tr("Вот и всё! Теперь закрепим на практике 💪") : caption?.text}
          </AppText>
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable onPress={toggle} style={styles.play} accessibilityLabel={ended ? tr("Смотреть снова") : playing ? tr("Пауза") : tr("Смотреть")}>
          <Ionicons name={ended ? "refresh" : playing ? "pause" : "play"} size={22} color={colors.onPrimary} />
        </Pressable>
        <Pressable
          style={styles.progressTouch}
          onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
          onPress={(e) => barWidth > 0 && seek((e.nativeEvent.locationX / barWidth) * script.duration)}
          accessibilityLabel={tr("Перемотать")}
        >
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${(elapsed / script.duration) * 100}%` }]} />
            {script.scenes.slice(1).map((s) => (
              <View key={s.start} style={[styles.tick, { left: `${(s.start / script.duration) * 100}%` }]} />
            ))}
          </View>
        </Pressable>
        <Text style={styles.time}>
          {formatClock(elapsed)} / {formatClock(script.duration)}
        </Text>
        <Pressable
          onPress={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])}
          style={styles.speed}
          accessibilityLabel={tr("Скорость")}
        >
          <Text style={styles.speedText}>{speed}×</Text>
        </Pressable>
      </View>

      <View style={styles.chapters}>
        {script.scenes.map((s, i) => {
          const current = i === sceneIndex;
          return (
            <Pressable
              key={s.start}
              onPress={() => {
                seek(s.start);
                setPlaying(true);
              }}
              style={[styles.chapter, current && styles.chapterCurrent]}
            >
              <Text style={[styles.chapterTime, current && styles.chapterTimeCurrent]}>{formatClock(s.start)}</Text>
              <AppText variant="body" weight={current ? "extrabold" : "semibold"} style={styles.flex} numberOfLines={1}>
                {s.title}
              </AppText>
              {current && !ended && <Ionicons name={playing ? "volume-high" : "pause"} size={16} color={colors.primaryDark} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  talking: {
    transform: [{ scale: 1.06 }, { translateY: -1 }],
  },
  flex: {
    flex: 1,
  },
  screen: {
    aspectRatio: 1.45,
    backgroundColor: codeColors.background,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 5px 0px ${colors.ink}`,
    overflow: "hidden",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: codeColors.header,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  barTitle: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: codeColors.comment,
    textAlign: "center",
  },
  rec: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  recDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  recText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: codeColors.comment,
  },
  editor: {
    padding: 14,
    gap: 1,
  },
  line: {
    flexDirection: "row",
  },
  lineNo: {
    width: 20,
    marginRight: 10,
    textAlign: "right",
    fontFamily: fonts.mono,
    fontSize: 13,
    lineHeight: 19,
    color: codeColors.gutter,
  },
  lineCode: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  cursor: {
    width: 8,
    height: 16,
    marginLeft: 1,
    backgroundColor: colors.primary,
  },
  titleCard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  titleText: {
    fontFamily: fonts.displayBold,
    fontSize: 22,
    lineHeight: 29,
    color: colors.white,
    textAlign: "center",
  },
  titleKazakh: {
    fontFamily: fonts.black,
    letterSpacing: 0,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(43, 29, 20, 0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  bigPlay: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2.5,
    borderColor: colors.ink,
    boxShadow: `0px 4px 0px ${colors.ink}`,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 4,
  },
  narrator: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.primaryTint,
    alignItems: "center",
    justifyContent: "center",
  },
  caption: {
    flex: 1,
    minHeight: 62,
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: radius.lg,
    borderBottomLeftRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  play: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  progressTouch: {
    flex: 1,
    paddingVertical: 12,
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  tick: {
    position: "absolute",
    top: 0,
    width: 2,
    height: "100%",
    backgroundColor: colors.border,
  },
  time: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.textSecondary,
  },
  speed: {
    minHeight: 32,
    justifyContent: "center",
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.ink,
    paddingHorizontal: 8,
  },
  speedText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.text,
  },
  chapters: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    boxShadow: `0px 3px 0px ${colors.border}`,
    overflow: "hidden",
  },
  chapter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: -1,
  },
  chapterCurrent: {
    backgroundColor: colors.primaryTint,
  },
  chapterTime: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.textMuted,
    width: 36,
  },
  chapterTimeCurrent: {
    color: colors.primaryDark,
  },
});
