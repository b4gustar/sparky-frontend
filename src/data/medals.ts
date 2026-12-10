import type { ArtId } from "@/components/illustrations/Art";

// Starter medal set from the spec (Spark_TZ 8.4). Conditions are checked on the device from the
// progress, portfolio and profile stores (src/lib/medals.ts); medals for duels, leagues, webinars
// and paid referrals come with those features and are shown as «Скоро».

export type MedalId =
  | "first-step"
  | "week-fire"
  | "month-fire"
  | "hundred"
  | "no-hints"
  | "top-student"
  | "builder"
  | "project-master"
  | "graduate"
  | "polyglot"
  | "curious"
  | "owl"
  | "early-bird"
  | "duelist"
  | "unbeatable"
  | "league-champion"
  | "diamond-league"
  | "friend"
  | "on-air";

export interface Medal {
  id: MedalId;
  name: string;
  art: ArtId;
  /** How to get it, shown under a gray medal. */
  condition: string;
  /** Hidden until earned. */
  secret?: boolean;
  /** The feature behind it is not in the app yet. */
  soon?: boolean;
}

export const MEDALS: Medal[] = [
  { id: "first-step", name: "Первый шаг", art: "medal-first-step", condition: "Пройди первый урок" },
  { id: "week-fire", name: "Неделя огня", art: "medal-week-fire", condition: "Учись 7 дней подряд" },
  { id: "month-fire", name: "Месяц огня", art: "medal-month-fire", condition: "Учись 30 дней подряд" },
  { id: "hundred", name: "Сотня", art: "medal-hundred", condition: "Учись 100 дней подряд" },
  { id: "no-hints", name: "Без подсказок", art: "medal-no-hints", condition: "Сдай 10 тестов сам, без подсказок" },
  { id: "top-student", name: "Отличник", art: "medal-top-student", condition: "Сдай 10 тестов на 100%" },
  { id: "builder", name: "Строитель", art: "medal-builder", condition: "Сдай первый проект" },
  { id: "project-master", name: "Мастер проектов", art: "medal-project-master", condition: "Сдай 10 проектов" },
  { id: "graduate", name: "Выпускник", art: "medal-graduate", condition: "Пройди все уроки одной программы" },
  { id: "polyglot", name: "Полиглот", art: "medal-polyglot", condition: "Учись в трёх направлениях: код, ИИ и дизайн" },
  { id: "curious", name: "Любопытный", art: "medal-curious", condition: "Задай коту Sparky 100 вопросов" },
  { id: "owl", name: "Сова", art: "medal-owl", condition: "Пройди урок после 22:00", secret: true },
  { id: "early-bird", name: "Ранняя пташка", art: "medal-early-bird", condition: "Пройди урок до 7:00", secret: true },
  { id: "duelist", name: "Дуэлянт", art: "medal-duelist", condition: "Победи в 10 дуэлях", soon: true },
  { id: "unbeatable", name: "Непобедимый", art: "medal-unbeatable", condition: "Выиграй 5 дуэлей подряд", soon: true },
  { id: "league-champion", name: "Чемпион лиги", art: "medal-league-champion", condition: "Займи 1 место в недельной лиге", soon: true },
  { id: "diamond-league", name: "Алмазная лига", art: "medal-diamond-league", condition: "Дойди до Алмазной лиги", soon: true },
  { id: "friend", name: "Друг Sparky", art: "medal-friend", condition: "Пригласи друга, который начнёт учиться", soon: true },
  { id: "on-air", name: "Был на эфире", art: "medal-on-air", condition: "Приходи на вебинар Sparky", soon: true },
];

/** The 10 leagues (Spark_TZ 8.5) — weekly leagues come in the next version. */
export const LEAGUES: { name: string; art: ArtId }[] = [
  { name: "Бронза", art: "league-1" },
  { name: "Серебро", art: "league-2" },
  { name: "Золото", art: "league-3" },
  { name: "Сапфир", art: "league-4" },
  { name: "Рубин", art: "league-5" },
  { name: "Изумруд", art: "league-6" },
  { name: "Аметист", art: "league-7" },
  { name: "Жемчуг", art: "league-8" },
  { name: "Обсидиан", art: "league-9" },
  { name: "Алмаз", art: "league-10" },
];
