import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

import { type SoundGroup, useProfileStore } from "@/store/profileStore";

// Звуки интерфейса (сгенерированы ElevenLabs: scripts/sounds.mjs). Короткие и тихие;
// уважают беззвучный режим телефона и настройки «Звуки» в профиле: все сразу или по группам.

const SOURCES = {
  tap: require("../../assets/sounds/tap.mp3"),
  pop: require("../../assets/sounds/pop.mp3"),
  correct: require("../../assets/sounds/correct.mp3"),
  wrong: require("../../assets/sounds/wrong.mp3"),
  complete: require("../../assets/sounds/complete.mp3"),
  coin: require("../../assets/sounds/coin.mp3"),
  streak: require("../../assets/sounds/streak.mp3"),
  unlock: require("../../assets/sounds/unlock.mp3"),
} as const;

export type SoundName = keyof typeof SOURCES;

/** Which switch in the profile a sound belongs to. */
export const SOUND_GROUP: Record<SoundName, SoundGroup> = {
  tap: "buttons",
  pop: "buttons",
  correct: "answers",
  wrong: "answers",
  complete: "rewards",
  coin: "rewards",
  streak: "rewards",
  unlock: "rewards",
};

const VOLUME: Record<SoundName, number> = { tap: 0.35, pop: 0.45, correct: 0.8, wrong: 0.6, complete: 0.85, coin: 0.7, streak: 0.7, unlock: 0.7 };

const players = new Map<SoundName, AudioPlayer>();
let modeSet = false;

export function playSound(name: SoundName) {
  const { soundOn, mutedSounds } = useProfileStore.getState();
  if (!soundOn || mutedSounds.includes(SOUND_GROUP[name])) return;
  try {
    if (!modeSet) {
      modeSet = true;
      void setAudioModeAsync({ playsInSilentMode: false }).catch(() => {});
    }
    let player = players.get(name);
    if (!player) {
      player = createAudioPlayer(SOURCES[name]);
      player.volume = VOLUME[name];
      players.set(name, player);
    }
    void player.seekTo(0);
    player.play();
  } catch {
    // Звук — украшение: без него приложение работает как обычно.
  }
}

/** A short vibration on an answer, unless «Вибрация» is off in the profile. Native only. */
export function vibrate(kind: "success" | "error") {
  if (Platform.OS === "web" || !useProfileStore.getState().vibrationOn) return;
  Haptics.notificationAsync(kind === "success" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
}
