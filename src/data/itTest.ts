import type { ArtId } from "@/components/illustrations/Art";
import { canAccessCourse, getCourse } from "@/data";
import { AvailableCourse, CourseId, PlanId } from "@/types/learning";

// IT test «Кто ты в IT?» (Spark_TZ 4.2): 10 questions, each answer leans to one of 4 archetypes.
// The result recommends a program and is shown to the parent in the cabinet.

export type ArchetypeId = "explorer" | "builder" | "creator" | "analyst";

export interface Archetype {
  id: ArchetypeId;
  name: string;
  art: ArtId;
  tagline: string;
  description: string;
  strengths: string[];
  /** Recommended programs, best first; the first one open on the family's plan is suggested. */
  courses: CourseId[];
  /** One line for the parent. */
  forParent: string;
}

export const ARCHETYPES: Record<ArchetypeId, Archetype> = {
  explorer: {
    id: "explorer",
    name: "Исследователь",
    art: "archetype-explorer",
    tagline: "Хочешь знать, как всё устроено",
    description: "Ты любишь задавать вопросы, пробовать новое и докапываться до сути. Тебе подойдёт мир ИИ и нейросетей.",
    strengths: ["Любопытство", "Новые идеи", "Быстрое обучение"],
    courses: ["ai", "python"],
    forParent: "Любознательный ребёнок: ему важно понимать, как всё работает. Лучше всего зайдут ИИ и нейросети.",
  },
  builder: {
    id: "builder",
    name: "Конструктор",
    art: "archetype-builder",
    tagline: "Создаёшь своими руками",
    description: "Игры, роботы, целые миры — тебе нравится собирать и сразу видеть результат. Код для тебя как большой конструктор.",
    strengths: ["Практика", "Упорство", "Результат"],
    courses: ["lua", "python"],
    forParent: "Практик: учится, когда сразу что-то создаёт. Лучше всего зайдут игры на Roblox и Python.",
  },
  creator: {
    id: "creator",
    name: "Творец",
    art: "archetype-creator",
    tagline: "Делаешь красиво и по-своему",
    description: "Ты замечаешь красоту и придумываешь своё. Сайты, интерфейсы и графика — твоя стихия.",
    strengths: ["Фантазия", "Вкус", "Внимание к деталям"],
    courses: ["design", "web"],
    forParent: "Творческий ребёнок с чувством стиля. Лучше всего зайдут сайты и дизайн интерфейсов.",
  },
  analyst: {
    id: "analyst",
    name: "Аналитик",
    art: "archetype-analyst",
    tagline: "Видишь логику во всём",
    description: "Ты любишь числа, порядок и головоломки. Находишь закономерности там, где другие видят хаос.",
    strengths: ["Логика", "Точность", "Терпение"],
    courses: ["python", "ai"],
    forParent: "Логик: любит точность и закономерности. Лучше всего зайдёт Python, дальше — анализ данных.",
  },
};

export interface ItQuestion {
  question: string;
  answers: { text: string; emoji: string; archetype: ArchetypeId }[];
}

export const IT_TEST: ItQuestion[] = [
  {
    question: "Что тебе интереснее всего на перемене?",
    answers: [
      { emoji: "🔭", text: "Узнать что-то новое и необычное", archetype: "explorer" },
      { emoji: "🧱", text: "Собрать что-нибудь из конструктора", archetype: "builder" },
      { emoji: "🎨", text: "Порисовать или придумать историю", archetype: "creator" },
      { emoji: "🧩", text: "Решить головоломку", archetype: "analyst" },
    ],
  },
  {
    question: "Ты открыл новую игру. Что сделаешь первым?",
    answers: [
      { emoji: "🗺️", text: "Обойду весь мир игры", archetype: "explorer" },
      { emoji: "🏗️", text: "Построю свою базу", archetype: "builder" },
      { emoji: "👕", text: "Настрою героя под свой стиль", archetype: "creator" },
      { emoji: "🏆", text: "Разберусь, как набрать больше очков", archetype: "analyst" },
    ],
  },
  {
    question: "Какой школьный проект тебе ближе?",
    answers: [
      { emoji: "🌋", text: "Узнать, как устроены вулканы", archetype: "explorer" },
      { emoji: "🤖", text: "Собрать модель робота", archetype: "builder" },
      { emoji: "🎬", text: "Снять мультик или сделать плакат", archetype: "creator" },
      { emoji: "📋", text: "Провести опрос и посчитать итоги", archetype: "analyst" },
    ],
  },
  {
    question: "Что бы ты хотел создать на компьютере?",
    answers: [
      { emoji: "💬", text: "Умного помощника, который отвечает на вопросы", archetype: "explorer" },
      { emoji: "🎮", text: "Свою игру", archetype: "builder" },
      { emoji: "📱", text: "Красивый сайт или приложение", archetype: "creator" },
      { emoji: "📊", text: "Программу, которая считает и предсказывает", archetype: "analyst" },
    ],
  },
  {
    question: "Если что-то сломалось, ты…",
    answers: [
      { emoji: "🔍", text: "Ищу, почему так бывает", archetype: "explorer" },
      { emoji: "🔧", text: "Разбираю и чиню сам", archetype: "builder" },
      { emoji: "✨", text: "Придумываю, как сделать лучше, чем было", archetype: "creator" },
      { emoji: "📝", text: "По шагам проверяю, где ошибка", archetype: "analyst" },
    ],
  },
  {
    question: "Какая суперсила тебе нравится больше?",
    answers: [
      { emoji: "🧠", text: "Знать ответ на любой вопрос", archetype: "explorer" },
      { emoji: "⚡", text: "Строить что угодно за секунду", archetype: "builder" },
      { emoji: "🖌️", text: "Оживлять рисунки", archetype: "creator" },
      { emoji: "🔮", text: "Предсказывать будущее по подсказкам", archetype: "analyst" },
    ],
  },
  {
    question: "Как тебе легче учиться?",
    answers: [
      { emoji: "🧪", text: "Пробую всё подряд и смотрю, что выйдет", archetype: "explorer" },
      { emoji: "🛠️", text: "Сразу делаю на практике", archetype: "builder" },
      { emoji: "🖼️", text: "Через картинки, видео и примеры", archetype: "creator" },
      { emoji: "📖", text: "Разбираю правило по шагам", archetype: "analyst" },
    ],
  },
  {
    question: "В команде ты обычно…",
    answers: [
      { emoji: "💡", text: "Придумываю новые идеи", archetype: "explorer" },
      { emoji: "💪", text: "Делаю главную часть работы", archetype: "builder" },
      { emoji: "🎀", text: "Отвечаю, чтобы было красиво", archetype: "creator" },
      { emoji: "🗂️", text: "Составляю план и слежу за ним", archetype: "analyst" },
    ],
  },
  {
    question: "Какое приложение ты бы улучшил?",
    answers: [
      { emoji: "📍", text: "Карты — добавил бы секретные места", archetype: "explorer" },
      { emoji: "🕹️", text: "Игру — добавил бы новые уровни", archetype: "builder" },
      { emoji: "🌈", text: "Мессенджер — сделал бы новый дизайн", archetype: "creator" },
      { emoji: "📈", text: "Дневник — добавил бы графики оценок", archetype: "analyst" },
    ],
  },
  {
    question: "Кем ты видишь себя через 10 лет?",
    answers: [
      { emoji: "🚀", text: "Исследователем ИИ", archetype: "explorer" },
      { emoji: "👾", text: "Разработчиком игр", archetype: "builder" },
      { emoji: "🎨", text: "Дизайнером", archetype: "creator" },
      { emoji: "🧮", text: "Аналитиком данных", archetype: "analyst" },
    ],
  },
];

/** The archetype with most answers; ties go to the one chosen last (the freshest answers). */
export function archetypeFor(answers: ArchetypeId[]): ArchetypeId {
  const counts: Record<ArchetypeId, number> = { explorer: 0, builder: 0, creator: 0, analyst: 0 };
  let best: ArchetypeId = answers[answers.length - 1] ?? "explorer";
  for (const a of answers) {
    counts[a] += 1;
    if (counts[a] >= counts[best]) best = a;
  }
  return best;
}

/** The first recommended program open on the family's plan (or the best one, to ask a parent). */
export function recommendedCourse(id: ArchetypeId, plan: PlanId): AvailableCourse | undefined {
  const courses = ARCHETYPES[id].courses.map((c) => getCourse(c)).filter((c): c is AvailableCourse => Boolean(c));
  return courses.find((c) => canAccessCourse(c, plan)) ?? courses[0];
}
