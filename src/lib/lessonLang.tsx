import { Fragment, type ReactNode, useEffect, useState } from "react";
import { Platform } from "react-native";

import { applyLessonTranslation } from "@/data";
import { setUiLang } from "@/i18n/ui";
import type { ContentTranslation } from "@/data/i18n";
import { ActiveLessonLang } from "@/lib/activeLessonLang";
import { usePersistHydrated } from "@/lib/auth";
import { APP_URL } from "@/lib/links";
import { type LessonLang, useLessonLangStore } from "@/store/lessonLangStore";

// «Язык»: the interface dictionaries are in the bundle (src/i18n/), so the interface switches at
// once. Kazakh and English lessons come from the site (public/i18n/<lang>.json, built by
// `npm run i18n-build`), not from the app bundle — about 2 MB a language. After loading, the
// translation is applied to the content and the app is remounted so every screen picks it up.
// No network → the lessons stay Russian (the interface is still translated).

export const LESSON_LANGS: { id: LessonLang; label: string; short: string; flag: string }[] = [
  { id: "ru", label: "Русский", short: "RU", flag: "🇷🇺" },
  { id: "kk", label: "Қазақша", short: "KZ", flag: "🇰🇿" },
  { id: "en", label: "English", short: "EN", flag: "🇬🇧" },
];

const cache = new Map<LessonLang, ContentTranslation>();

async function loadTranslation(lang: LessonLang): Promise<ContentTranslation | null> {
  if (lang === "ru") return null;
  const cached = cache.get(lang);
  if (cached) return cached;
  const url = Platform.OS === "web" ? `/i18n/${lang}.json` : `${APP_URL}/i18n/${lang}.json`;
  // A stuck mobile connection mustn't keep the lessons waiting forever: give up after 30 s.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as ContentTranslation;
    if (data?.v !== 1 || !data.courses) return null;
    cache.set(lang, data);
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Wraps the app: shows Russian at once (also in the static web HTML). Once the setting is read, the
 * interface switches to the chosen language right away; the lessons follow when their translation
 * has loaded. Each change remounts the screens under a new key.
 */
export function LessonLangGate({ children }: { children: ReactNode }) {
  const lang = useLessonLangStore((s) => s.lang);
  const hydrated = usePersistHydrated(useLessonLangStore);
  // The interface language and the language the lessons are shown in now (Russian until loaded).
  const [ui, setUi] = useState<LessonLang>("ru");
  const [lessons, setLessons] = useState<LessonLang>("ru");

  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    const ready = lang === "ru" ? null : (cache.get(lang) ?? null);
    // A microtask, not a synchronous setState in the effect. The interface doesn't wait for the
    // download (that took seconds on a phone and never ended offline); the lessons are Russian
    // until their file has loaded.
    void Promise.resolve().then(() => {
      if (!alive) return;
      setUiLang(lang);
      applyLessonTranslation(ready);
      setUi(lang);
      setLessons(ready ? lang : "ru");
    });
    if (lang !== "ru" && !ready) {
      loadTranslation(lang).then((t) => {
        if (!alive || !t) return;
        applyLessonTranslation(t);
        setLessons(lang);
      });
    }
    return () => {
      alive = false;
    };
  }, [hydrated, lang]);

  return (
    <ActiveLessonLang.Provider value={ui}>
      <Fragment key={`${ui}:${lessons}`}>{children}</Fragment>
    </ActiveLessonLang.Provider>
  );
}
