import type { LessonLang } from "@/store/lessonLangStore";

import enDict from "./en";
import kkDict from "./kk";

// The app's interface in Russian, Kazakh or English. The Russian text IS the key:
//   tr("Мой курс")                       → «Менің курсым» / "My course"
//   tr("Ещё {n} XP до ранга «{rank}»", { n: 380, rank: tr(next.name) })
//   trPlural(3, ["день", "дня", "дней"])  → «күн» / "days" (the number is printed separately)
// Dictionaries: src/i18n/kk/*.ts and src/i18n/en/*.ts (one file per area of the app). A string
// that isn't in the dictionary stays Russian. `npm run i18n-ui-check` lists missing ones.
//
// The language is set by LessonLangGate (src/lib/lessonLang.tsx), which then remounts the app, so
// call tr() during render — never at module level (a constant computed at import stays Russian).

let uiLang: LessonLang = "ru";

const DICTS: Record<Exclude<LessonLang, "ru">, Record<string, string>> = {
  kk: kkDict,
  en: enDict,
};

export function setUiLang(lang: LessonLang): void {
  uiLang = lang;
}

export function getUiLang(): LessonLang {
  return uiLang;
}

function fill(text: string, vars?: Record<string, string | number>): string {
  return vars
    ? text.replace(/\{(\w+)\}/g, (all, key: string) =>
        key in vars ? String(vars[key]) : all,
      )
    : text;
}

/** The interface string in the current language; `{name}` placeholders are filled from `vars`. */
export function tr(ru: string, vars?: Record<string, string | number>): string {
  const translated = uiLang === "ru" ? undefined : DICTS[uiLang][ru];
  return fill(translated || ru, vars);
}

/**
 * The noun form for a number: Russian has 3 forms, English 2 («day»/«days»), Kazakh one (a noun
 * after a number doesn't change). Dictionary key: the Russian forms joined by «|», e.g.
 * "день|дня|дней" → en "day|days", kk "күн".
 */
export function trPlural(n: number, forms: [string, string, string]): string {
  if (uiLang === "ru") return ruPlural(n, forms);
  const translated = DICTS[uiLang][forms.join("|")];
  if (!translated) return ruPlural(n, forms);
  const parts = translated.split("|");
  if (uiLang === "en")
    return Math.abs(n) === 1 ? parts[0] : (parts[1] ?? parts[0]);
  return parts[0];
}

function ruPlural(n: number, forms: [string, string, string]): string {
  const mod10 = Math.abs(n) % 10;
  const mod100 = Math.abs(n) % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

/** Locale for dates and numbers: «12 ноября», «12 қараша», "November 12". */
export function uiLocale(): string {
  return uiLang === "kk" ? "kk-KZ" : uiLang === "en" ? "en-GB" : "ru-RU";
}

const KK_MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * A date in the interface language: «12 ноября 2026», «12 қараша 2026 ж.», "12 November 2026".
 * Kazakh is built by hand: Chrome and Hermes often have no Kazakh month names and print «2026 M11 12».
 */
export function formatUiDate(
  date: Date | string | number,
  { year = false, month = "long", time = false }: { year?: boolean; month?: "long" | "short"; time?: boolean } = {},
): string {
  const d = new Date(date);
  if (uiLang === "kk") {
    const name = KK_MONTHS[d.getMonth()];
    let text = `${d.getDate()} ${month === "short" ? `${name.slice(0, 3)}.` : name}`;
    if (year) text += ` ${d.getFullYear()} ж.`;
    if (time) text += `, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    return text;
  }
  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month,
    ...(year ? { year: "numeric" } : {}),
    ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
  };
  return time ? d.toLocaleString(uiLocale(), options) : d.toLocaleDateString(uiLocale(), options);
}
