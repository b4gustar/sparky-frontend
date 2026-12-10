import type { CourseContent, CourseId, Lesson, Term, Unit } from "@/types/learning";

// Open shell: the real lessons are not part of this repository. Every program gets the same small
// demo course — 2 topics × 3 lessons with every step type — so the path, the lesson player, unit
// tests and flashcards can be tried. Put real content in src/data/courses/<course>.ts and map it in
// src/data/index.ts (shape: CourseContent in src/types/learning.ts).

const EMOJI = ["👋", "🧩", "🚀", "🎯", "⭐", "🏆"];

const TERMS: Term[] = [
  { term: "Спарки", meaning: "Валюта приложения: даются за уроки, тесты и проекты" },
  { term: "XP", meaning: "Очки опыта за пройденные уроки" },
  { term: "Серия", meaning: "Сколько дней подряд ты занимаешься" },
];

function demoLesson(courseId: CourseId, name: string, hello: string, unitId: string, id: string, n: number): Lesson {
  return {
    id,
    courseId,
    unitId,
    title: `Демо-урок ${n}`,
    description: "Пример урока со всеми типами заданий",
    emoji: EMOJI[(n - 1) % EMOJI.length],
    xp: 10,
    steps: [
      {
        type: "theory",
        title: "Как устроен урок",
        text: `Это демо-урок программы «${name}». Настоящие уроки в открытую версию не входят.\n\nУрок — это **короткая теория** и задания: выбрать ответ, вставить пропуск, собрать строки по порядку и ввести ответ.`,
        code: hello,
        tip: "За урок без ошибок дают бонусные Спарки.",
      },
      {
        type: "quiz",
        question: "Сколько будет 2 + 2?",
        options: ["4", "3", "5", "22"],
        answer: 0,
        explanation: "2 + 2 = 4.",
      },
      {
        type: "fill",
        question: "Вставь пропущенное слово",
        code: "Кот ___ на ноутбуке",
        lang: "text",
        options: ["печатает", "плавает", "летает"],
        answer: "печатает",
        explanation: "Sparky печатает на ноутбуке.",
      },
      {
        type: "order",
        question: "Расставь шаги урока по порядку",
        lines: ["Открой урок", "Прочитай теорию", "Реши задания", "Получи Спарки"],
        lang: "text",
        explanation: "Сначала теория, потом задания и награда.",
      },
      {
        type: "input",
        question: "Как зовут кота-наставника? Напиши латиницей",
        answers: ["Sparky"],
        placeholder: "Имя",
        explanation: "Наставника зовут Sparky.",
      },
      {
        type: "practice",
        title: "💻 На компьютере",
        text: "В настоящем уроке здесь задание в программе курса.",
        tasks: ["Открой программу курса", "Повтори пример из урока", "Покажи результат родителям"],
        code: hello,
        result: "Пример заработал",
      },
    ],
  };
}

export function demoCourse(courseId: CourseId, name: string, hello: string): CourseContent {
  const units: Unit[] = [1, 2].map((u) => ({
    id: `${courseId}-unit-${u}`,
    courseId,
    title: `Тема ${u}`,
    description: u === 1 ? "Первые шаги" : "Закрепляем",
    order: u,
    lessonIds: [1, 2, 3].map((l) => `${courseId}-${(u - 1) * 3 + l}`),
  }));
  const lessons = units.flatMap((unit, u) =>
    unit.lessonIds.map((id, l) => demoLesson(courseId, name, hello, unit.id, id, u * 3 + l + 1)),
  );
  return { units, lessons, terms: TERMS };
}
