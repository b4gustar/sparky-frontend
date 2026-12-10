import voice from "@/data/voice.json";
import voiceKk from "@/data/voice.kk.json";
import { tr } from "@/i18n/ui";
import { CodeLang, Lesson } from "@/types/learning";

import { apiUrl } from "./mentor";
import { narration, voiceKey } from "./narration";

// «Видеоурок»: a narrated screencast generated from the lesson's theory — Sparky types the code
// while subtitles explain it. Phrases voiced by scripts/voice.mjs play along; their durations
// set the subtitle timing. Timings are in milliseconds.

export interface VideoCaption {
  text: string;
  at: number;
  /** Voice-over clip (public/voice/<voice>.mp3, e.g. "kk/abc" for Kazakh) and its length, when the phrase is voiced. */
  voice?: string;
  voiceMs?: number;
}

export interface VideoScene {
  title: string;
  start: number;
  duration: number;
  captions: VideoCaption[];
  code?: string;
  lang?: CodeLang;
  typingStart: number;
  typingDuration: number;
}

export interface VideoScript {
  scenes: VideoScene[];
  duration: number;
}

const TYPE_MS_PER_CHAR = 32;
const MAX_TYPING = 7000;
/** Pause after a voiced phrase. */
const VOICE_GAP = 450;

// Clips are keyed by the hash of the exact phrase, so a Russian and a Kazakh lesson find their own
// voice without knowing the language: Russian in public/voice, Kazakh in public/voice/kk.
const clipSets: { dir: string; clips: Record<string, number> }[] = [
  { dir: "", clips: (voice as { clips: Record<string, number> }).clips },
  { dir: "kk/", clips: (voiceKk as { clips: Record<string, number> }).clips },
];

export function voiceUrl(key: string): string {
  return apiUrl(`/voice/${key}.mp3`);
}

function caption(text: string, at: number): VideoCaption {
  const key = voiceKey(text);
  for (const set of clipSets) {
    const voiceMs = set.clips[key];
    if (voiceMs) return { text, at, voice: set.dir + key, voiceMs };
  }
  return { text, at };
}

function captionMs(c: VideoCaption): number {
  return c.voiceMs ? c.voiceMs + VOICE_GAP : Math.min(7000, Math.max(2400, 1400 + c.text.length * 48));
}

function scene(title: string, texts: string[], start: number, code?: string, lang?: CodeLang): VideoScene {
  let at = 0;
  const captions = texts.map((text) => {
    const c = caption(text, at);
    at += captionMs(c);
    return c;
  });
  const typingStart = code ? 500 : 0;
  const typingDuration = code ? Math.min(MAX_TYPING, code.length * TYPE_MS_PER_CHAR) : 0;
  const duration = Math.max(at, typingStart + typingDuration + 1500);
  return { title, start, duration, captions, code, lang, typingStart, typingDuration };
}

export function buildVideo(lesson: Lesson): VideoScript {
  const scenes: VideoScene[] = [];
  let time = 0;
  for (const s of narration(lesson, tr)) {
    const built = scene(s.title, s.texts, time, s.code, s.lang);
    scenes.push(built);
    time += built.duration;
  }
  return { scenes, duration: time };
}

/** "1:05" */
export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
