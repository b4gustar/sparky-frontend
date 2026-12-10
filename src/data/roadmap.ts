import type { CourseId } from "@/types/learning";

// План на год: блоки по курсам каталога, 6 на первое полугодие и 4 на второе. Каждый блок
// заканчивается проектом и сертификатом. В открытой версии описания блоков — заглушки. Начинаем с Python —
// объяснение в PYTHON_FIRST.

export interface RoadmapBlock {
  courseId: CourseId;
  /** Полугодие: 1 — месяцы 1–6, 2 — месяцы 7–12. */
  half: 1 | 2;
  /** Коротко, что ребёнок сможет сделать после блока. */
  outcome: string;
  /** Что он изучит — 2–3 пункта. */
  learns: string[];
}

export const ROADMAP: RoadmapBlock[] = [
  {
    courseId: "python",
    half: 1,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  {
    courseId: "pygame",
    half: 1,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  {
    courseId: "bots",
    half: 1,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  {
    courseId: "data",
    half: 1,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  {
    courseId: "ml",
    half: 1,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  {
    courseId: "mobile",
    half: 1,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  // ---------- Второе полугодие ----------
  {
    courseId: "web",
    half: 2,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  {
    courseId: "javascript",
    half: 2,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  {
    courseId: "cyber",
    half: 2,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
  {
    courseId: "unity",
    half: 2,
    outcome: "Сделаешь свой проект по программе",
    learns: ["Тема 1", "Тема 2", "Итоговый проект"],
  },
];

export const PLAN_WEEKS = 52; // год
const WEEKS_PER_MONTH = PLAN_WEEKS / 12;

/** Сколько часов в неделю можно выбрать. */
export const WEEKLY_HOURS = [1, 2, 3, 5] as const;

/** Время на блок из его содержания: урок ~20 мин, тест темы ~15 мин, практикум ~1 ч, большой проект ~2 ч. */
export function blockHours(lessons: number, tests: number, practicums: number, bigProjects: number) {
  return (lessons * 20 + tests * 15) / 60 + practicums + bigProjects * 2;
}

/**
 * План при hoursPerWeek часах в неделю: блоки идут подряд, каждый занимает столько недель,
 * сколько требует его содержание (по накопленным часам, без округления каждого блока).
 * В план попадают блоки, которые успеешь закончить за год.
 */
export function planFor(hoursPerWeek: number, hoursByBlock: number[]) {
  let hoursSoFar = 0;
  const schedule = hoursByBlock.map((h) => {
    const fromWeek = Math.floor(hoursSoFar / hoursPerWeek);
    hoursSoFar += h;
    const toWeek = Math.max(fromWeek + 1, Math.ceil(hoursSoFar / hoursPerWeek - 1e-9));
    return { fromWeek, toWeek, monthFrom: Math.floor(fromWeek / WEEKS_PER_MONTH) + 1, monthTo: Math.max(1, Math.ceil(toWeek / WEEKS_PER_MONTH - 1e-9)) };
  });
  // Считаем только блоки, которые успеешь закончить за год
  const blocks = Math.max(1, schedule.filter((b) => b.toWeek <= PLAN_WEEKS).length);
  const totalHours = Math.round(Math.min(hoursPerWeek * PLAN_WEEKS, hoursByBlock.slice(0, blocks).reduce((n, h) => n + h, 0)));
  // На уроки уходит ~60% времени, остальное — тесты и проекты
  const lessonsPerWeek = Math.max(1, Math.round((hoursPerWeek * 60 * 0.6) / 20));
  return { totalHours, blocks, schedule, lessonsPerWeek };
}

export const PYTHON_FIRST = {
  title: "Начни с Python",
  reasons: [
    { icon: "chatbubble-ellipses-outline", text: "Читается почти как обычный английский — меньше скобок и непонятных знаков" },
    { icon: "flash-outline", text: "Первая программа заработает через 5 минут" },
    { icon: "git-branch-outline", text: "Дальше открыты все пути: игры, Telegram-боты, нейросети и анализ данных" },
    { icon: "briefcase-outline", text: "На Python пишут в Google, NASA и в нейросетях — это настоящий рабочий язык" },
  ],
} as const;
