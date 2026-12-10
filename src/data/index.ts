import { applyTranslation, type ContentTranslation } from "@/data/i18n";
import { planIncludes } from "@/data/plans";
import { shuffled } from "@/lib/exercise";
import {
  AvailableCourse,
  CodeLang,
  Course,
  CourseCategory,
  CourseContent,
  CourseId,
  Lesson,
  PlanId,
  SessionStep,
  Term,
  isExercise,
  Unit,
} from "@/types/learning";

import { demoCourse } from "./courses/demo";

// The catalog: 21 programs in three directions — programming, AI and design. In this open shell every
// program has the same demo lessons (src/data/courses/demo.ts); the real course content isn't included.

export const AVAILABLE_COURSES: AvailableCourse[] = [
  {
    id: "python",
    name: "Python",
    badge: "Py",
    description: "Первый язык для старта: игры, боты и анализ данных",
    age: "С 10 лет",
    color: "#3776AB",
    textColor: "#FFD43B",
    lang: "python",
    available: true,
    category: "code",
    plan: "start",
    hello: (name) => `print("Привет, ${name}!")`,
  },
  {
    id: "web",
    name: "HTML и CSS",
    badge: "</>",
    description: "Свой первый сайт с нуля: теги, ссылки и стили",
    age: "С 9 лет",
    color: "#E34F26",
    textColor: "#FFFFFF",
    lang: "html",
    available: true,
    category: "code",
    plan: "start",
    hello: (name) => `<h1>Привет, ${name}!</h1>`,
  },
  {
    id: "ai",
    name: "ИИ для школьников",
    badge: "AI",
    description: "Как работают нейросети и как с ними дружить",
    age: "С 9 лет",
    color: "#D97757",
    textColor: "#FFFFFF",
    lang: "prompt",
    available: true,
    category: "ai",
    plan: "start",
    hello: (name) => `ИИ, скажи: «Привет, ${name}!»`,
  },
  {
    id: "javascript",
    name: "JavaScript",
    badge: "JS",
    description: "Язык интернета: интерактивные сайты и браузерные игры",
    age: "С 11 лет",
    color: "#F7DF1E",
    textColor: "#1F1F1F",
    lang: "javascript",
    available: true,
    category: "code",
    plan: "standard",
    hello: (name) => `console.log("Привет, ${name}!");`,
  },
  {
    id: "lua",
    name: "Lua для Roblox",
    badge: "Lua",
    description: "Скрипты и игровые механики для Roblox Studio",
    age: "С 10 лет",
    color: "#00A2FF",
    textColor: "#FFFFFF",
    lang: "lua",
    available: true,
    category: "code",
    plan: "standard",
    hello: (name) => `print("Привет, ${name}!")`,
  },
  {
    id: "design",
    name: "Дизайн интерфейсов",
    badge: "UI",
    description: "Красивые и удобные приложения и сайты в Figma",
    age: "С 10 лет",
    color: "#FF4F81",
    textColor: "#FFFFFF",
    lang: "css",
    available: true,
    category: "design",
    plan: "standard",
    hello: (name) => `.hi::after { content: "Привет, ${name}!"; }`,
  },
  {
    id: "scratch",
    name: "Scratch: первые игры",
    badge: "Sc",
    description: "Собираем игры из блоков — без единой строчки кода",
    age: "С 8 лет",
    color: "#FF8C1A",
    textColor: "#FFFFFF",
    lang: "text",
    available: true,
    category: "code",
    plan: "pro",
    hello: (name) => `говорить [Привет, ${name}!] (2) секунд`,
  },
  {
    id: "pygame",
    name: "Игры на Python",
    badge: "Pg",
    description: "2D-игры на Pygame: герои, уровни и враги",
    age: "С 11 лет",
    color: "#2B5B84",
    textColor: "#FFE873",
    lang: "python",
    available: true,
    category: "code",
    plan: "pro",
    hello: (name) => `pygame.display.set_caption("Привет, ${name}!")`,
  },
  {
    id: "bots",
    name: "Telegram-боты",
    badge: "Bot",
    description: "Свой бот на Python: викторины, напоминалки, игры",
    age: "С 12 лет",
    color: "#229ED9",
    textColor: "#FFFFFF",
    lang: "python",
    available: true,
    category: "code",
    plan: "pro",
    hello: (name) => `await message.answer("Привет, ${name}!")`,
  },
  {
    id: "cpp",
    name: "C++ и олимпиады",
    badge: "C++",
    description: "Алгоритмы и подготовка к олимпиадам по информатике",
    age: "С 12 лет",
    color: "#00599C",
    textColor: "#FFFFFF",
    lang: "cpp",
    available: true,
    category: "code",
    plan: "pro",
    hello: (name) => `cout << "Привет, ${name}!" << endl;`,
  },
  {
    id: "unity",
    name: "C# и Unity",
    badge: "C#",
    description: "3D-игры на движке Unity",
    age: "С 12 лет",
    color: "#222C37",
    textColor: "#FFFFFF",
    lang: "csharp",
    available: true,
    category: "code",
    plan: "pro",
    hello: (name) => `Debug.Log("Привет, ${name}!");`,
  },
  {
    id: "neuro",
    name: "Нейросети для учёбы",
    badge: "NN",
    description: "ИИ-инструменты для учёбы, проектов и творчества",
    age: "С 10 лет",
    color: "#0F766E",
    textColor: "#FFFFFF",
    lang: "prompt",
    available: true,
    category: "ai",
    plan: "pro",
    hello: (name) => `Задача: поздравь ${name} с началом учёбы`,
  },
  {
    id: "java",
    name: "Java и Minecraft",
    badge: "Jv",
    description: "Моды и плагины для Minecraft",
    age: "С 12 лет",
    color: "#E76F00",
    textColor: "#FFFFFF",
    lang: "java",
    available: true,
    category: "code",
    plan: "max",
    hello: (name) => `System.out.println("Привет, ${name}!");`,
  },
  {
    id: "ml",
    name: "Машинное обучение",
    badge: "ML",
    description: "Учим модели на данных: от котиков до прогнозов",
    age: "С 13 лет",
    color: "#1E3A8A",
    textColor: "#FFFFFF",
    lang: "python",
    available: true,
    category: "ai",
    plan: "max",
    hello: (name) => `print("Модель обучена. Привет, ${name}!")`,
  },
  {
    id: "ai-art",
    name: "ИИ-арт",
    badge: "Art",
    description: "Картинки, музыка и видео с нейросетями",
    age: "С 10 лет",
    color: "#DB2777",
    textColor: "#FFFFFF",
    lang: "prompt",
    available: true,
    category: "ai",
    plan: "max",
    hello: (name) => `Кот в очках машет лапой: «Привет, ${name}!»`,
  },
  {
    id: "data",
    name: "Анализ данных",
    badge: "Da",
    description: "Таблицы, графики и выводы на Python",
    age: "С 12 лет",
    color: "#0891B2",
    textColor: "#FFFFFF",
    lang: "python",
    available: true,
    category: "ai",
    plan: "max",
    hello: (name) => `df[df["имя"] == "${name}"].head()`,
  },
  {
    id: "cv",
    name: "Компьютерное зрение",
    badge: "CV",
    description: "Как ИИ узнаёт лица, предметы и жесты",
    age: "С 13 лет",
    color: "#134E4A",
    textColor: "#5EEAD4",
    lang: "python",
    available: true,
    category: "ai",
    plan: "max",
    hello: (name) => `cv2.imshow("Привет, ${name}!", img)`,
  },
  {
    id: "blender",
    name: "3D в Blender",
    badge: "3D",
    description: "Модели, анимация и рендер для игр",
    age: "С 11 лет",
    color: "#EA7600",
    textColor: "#FFFFFF",
    lang: "text",
    available: true,
    category: "design",
    plan: "max",
    hello: (name) => `Shift+A → Text → «Привет, ${name}!»`,
  },
  {
    id: "graphic",
    name: "Графический дизайн",
    badge: "Gd",
    description: "Постеры, логотипы и motion-дизайн",
    age: "С 10 лет",
    color: "#E11D48",
    textColor: "#FFFFFF",
    lang: "text",
    available: true,
    category: "design",
    plan: "max",
    hello: (name) => `Заголовок «Привет, ${name}!» · #FF8A00`,
  },
  {
    id: "mobile",
    name: "Мобильные приложения",
    badge: "App",
    description: "Своё приложение для телефона",
    age: "С 13 лет",
    color: "#0EA5E9",
    textColor: "#FFFFFF",
    lang: "javascript",
    available: true,
    category: "code",
    plan: "max",
    hello: (name) => `<Text>Привет, ${name}!</Text>`,
  },
  {
    id: "cyber",
    name: "Кибербезопасность",
    badge: "Sec",
    description: "Как защищать аккаунты, сети и данные",
    age: "С 12 лет",
    color: "#14532D",
    textColor: "#86EFAC",
    lang: "python",
    available: true,
    category: "code",
    plan: "max",
    hello: (name) => `print("Привет, ${name}! Включи 2FA 🔐")`,
  },
];

/** Kept for screens that show programs without lessons yet; every program has lessons now. */
export const UPCOMING_COURSES: Course[] = [];

export const CATALOG: Course[] = [...AVAILABLE_COURSES, ...UPCOMING_COURSES];

export const CATEGORY_LABELS: Record<CourseCategory, string> = {
  code: "Программирование",
  ai: "ИИ",
  design: "Дизайн",
};

/** True when the plan opens this program. */
export function canAccessCourse(course: Pick<Course, "plan">, plan: PlanId): boolean {
  return planIncludes(plan, course.plan);
}

const CONTENT = Object.fromEntries(
  AVAILABLE_COURSES.map((c) => [c.id, demoCourse(c.id, c.name, c.hello("Sparky"))]),
) as Record<CourseId, CourseContent>;

export const LESSONS: Lesson[] = Object.values(CONTENT).flatMap((c) => c.lessons);

/** Shows lessons, terms and course names in another language (null = Russian). See src/data/i18n.ts. */
export function applyLessonTranslation(t: ContentTranslation | null): void {
  applyTranslation(CONTENT, AVAILABLE_COURSES, t);
}

export function getCourse(id: CourseId | null | undefined): AvailableCourse | undefined {
  return AVAILABLE_COURSES.find((c) => c.id === id);
}

export function isCourseId(id: string): id is CourseId {
  return id in CONTENT;
}

export function getUnits(courseId: CourseId): Unit[] {
  return [...CONTENT[courseId].units].sort((a, b) => a.order - b.order);
}

export function getLesson(id: string | undefined): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

/** Lessons of a course in learning order (unit by unit). */
export function getCourseLessons(courseId: CourseId): Lesson[] {
  return getUnits(courseId).flatMap((unit) =>
    unit.lessonIds.map((id) => getLesson(id)).filter((l): l is Lesson => Boolean(l)),
  );
}

export function getTerms(courseId: CourseId): Term[] {
  return CONTENT[courseId].terms;
}

/** First lesson in the course that hasn't been completed yet. */
export function getNextLesson(courseId: CourseId, completed: Record<string, unknown>): Lesson | undefined {
  return getCourseLessons(courseId).find((l) => !completed[l.id]);
}

export function getLessonLang(lesson: Lesson, stepLang?: CodeLang): CodeLang {
  return stepLang ?? getCourse(lesson.courseId)?.lang ?? "text";
}

export function stepKey(lessonId: string, index: number): string {
  return `${lessonId}#${index}`;
}

export function lessonToSession(lesson: Lesson): SessionStep[] {
  return lesson.steps.map((step, index) => ({
    key: stepKey(lesson.id, index),
    lessonId: lesson.id,
    courseId: lesson.courseId,
    step,
  }));
}

/** Resolves stored mistake keys ("lessonId#index") back into exercise steps. */
export function getStepsByKeys(keys: string[]): SessionStep[] {
  return keys.flatMap((key) => {
    const [lessonId, rawIndex] = key.split("#");
    const lesson = getLesson(lessonId);
    const step = lesson?.steps[Number(rawIndex)];
    if (!lesson || !step || !isExercise(step)) return [];
    return [{ key, lessonId: lesson.id, courseId: lesson.courseId, step }];
  });
}

/** All exercise steps from the given lessons. */
export function getExerciseSteps(lessons: Lesson[]): SessionStep[] {
  return lessons.flatMap((lesson) =>
    lessonToSession(lesson).filter((s) => isExercise(s.step)),
  );
}

export function getUnit(unitId: string | undefined): Unit | undefined {
  return Object.values(CONTENT)
    .flatMap((c) => c.units)
    .find((u) => u.id === unitId);
}

export function getUnitLessons(unit: Unit): Lesson[] {
  return unit.lessonIds.map((id) => getLesson(id)).filter((l): l is Lesson => Boolean(l));
}

export const UNIT_TEST_SIZE = 8;
/** Share of right answers needed to pass a unit test. */
export const TEST_PASS_SCORE = 0.7;

/** A unit test: random exercises from all lessons of the unit. */
export function buildUnitTest(unit: Unit): SessionStep[] {
  return shuffled(getExerciseSteps(getUnitLessons(unit))).slice(0, UNIT_TEST_SIZE);
}
