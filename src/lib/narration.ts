import type { CodeLang, Lesson } from "@/types/learning";

// What Sparky says in a lesson's «Видеоурок», scene by scene. Shared by the player (src/lib/video.ts)
// and scripts/voice.mjs, which voices every phrase with ElevenLabs. Node loads this file directly
// (type stripping), so keep it free of runtime imports.

export interface NarrationScene {
  title: string;
  texts: string[];
  code?: string;
  lang?: CodeLang;
}

/** Plain sentences from lesson text: no **bold** or `code` marks (code such as `**` stays). */
export function sentences(text: string): string[] {
  return text
    .split("`")
    .map((part, i) => (i % 2 ? part : part.replace(/\*\*/g, "")))
    .join("")
    .replace(/([.!?…])\s+/g, "$1\n")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Translates a phrase with `{name}` placeholders: the app passes tr() from @/i18n/ui. */
export type NarrationTranslate = (ru: string, vars?: Record<string, string | number>) => string;

/** Russian as is: the voice-over clips are keyed by the hash of these exact Russian phrases. */
const russian: NarrationTranslate = (ru, vars) =>
  vars ? ru.replace(/\{(\w+)\}/g, (all, key: string) => (key in vars ? String(vars[key]) : all)) : ru;

export function narration(lesson: Lesson, tr: NarrationTranslate = russian): NarrationScene[] {
  const scenes: NarrationScene[] = [
    { title: lesson.title, texts: [tr("Привет! Сегодня урок «{title}».", { title: lesson.title }), `${lesson.description}.`] },
  ];
  for (const step of lesson.steps) {
    if (step.type !== "theory") continue;
    const texts = sentences(step.text);
    if (step.tip) texts.push(tr("Совет: {text}", { text: sentences(step.tip).join(" ") }));
    scenes.push({ title: step.title, texts, code: step.code, lang: step.lang });
  }
  scenes.push({ title: tr("Практика"), texts: [tr("Теперь закрепим знания на практике."), tr("Жми «Начать урок» — и вперёд за Спарками!")] });
  return scenes;
}

/** Name of a phrase's voice-over file: cyrb53 hash of the text in base 36. */
export function voiceKey(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
