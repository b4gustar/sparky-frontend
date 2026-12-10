export type CourseId =
  | "python"
  | "javascript"
  | "web"
  | "lua"
  | "ai"
  | "design"
  | "scratch"
  | "pygame"
  | "bots"
  | "cpp"
  | "unity"
  | "neuro"
  | "java"
  | "ml"
  | "ai-art"
  | "data"
  | "cv"
  | "blender"
  | "graphic"
  | "mobile"
  | "cyber";

/** `prompt` is plain text shown as a request to an AI chat (prompt.txt). */
export type CodeLang = "python" | "javascript" | "html" | "css" | "lua" | "cpp" | "csharp" | "java" | "prompt" | "text";

/** Directions of the catalog: programming, AI and design. */
export type CourseCategory = "code" | "ai" | "design";

/** Subscription plans from the cheapest to the full catalog. */
export type PlanId = "start" | "standard" | "pro" | "max";

export interface Course {
  id: string;
  name: string;
  /** Short label shown on the course badge, e.g. "Py". */
  badge: string;
  description: string;
  /** Recommended age, e.g. "С 10 лет". */
  age: string;
  color: string;
  textColor: string;
  lang: CodeLang;
  available: boolean;
  category: CourseCategory;
  /** The cheapest plan that includes this program. */
  plan: PlanId;
}

export interface AvailableCourse extends Course {
  id: CourseId;
  available: true;
  /** A tiny "hello" program in this language, used in greetings. */
  hello: (name: string) => string;
}

export interface Unit {
  id: string;
  courseId: CourseId;
  title: string;
  description: string;
  order: number;
  lessonIds: string[];
}

export interface TheoryStep {
  type: "theory";
  title: string;
  /** Supports **bold** and `inline code`. Blank lines split paragraphs. */
  text: string;
  code?: string;
  lang?: CodeLang;
  tip?: string;
}

export interface QuizStep {
  type: "quiz";
  question: string;
  code?: string;
  lang?: CodeLang;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  explanation: string;
}

export interface FillStep {
  type: "fill";
  question: string;
  /** Code with exactly one `___` blank. */
  code: string;
  lang?: CodeLang;
  options: string[];
  answer: string;
  explanation: string;
}

export interface OrderStep {
  type: "order";
  question: string;
  /** Lines in the correct order — shuffled for the student. */
  lines: string[];
  lang?: CodeLang;
  explanation: string;
}

export interface InputStep {
  type: "input";
  question: string;
  code?: string;
  lang?: CodeLang;
  /** Accepted answers (compared ignoring case and extra spaces). */
  answers: string[];
  placeholder?: string;
  explanation: string;
}

/** A ready project in public/kits/ that the student downloads, runs and shows to the parents. */
export interface Kit {
  /** Button label, e.g. "Игра «Угадай число»". */
  title: string;
  /** Path under public/, e.g. "kits/python/guess-number.py" (served at <APP_URL>/kits/…). */
  file: string;
}

/**
 * «💻 На компьютере»: the student does the lesson for real — opens the program on a computer,
 * types or runs the code and sees the result. Not graded (like theory): the lesson counts even if
 * there's no computer nearby right now.
 */
export interface PracticeStep {
  type: "practice";
  title: string;
  /** What we do and why. Supports **bold** and `inline code`. */
  text: string;
  /** 2–6 short actions to tick off on the computer. */
  tasks: string[];
  code?: string;
  lang?: CodeLang;
  /** What the student sees when it works, e.g. "В окне появится «Привет, мир!»". */
  result?: string;
  download?: Kit;
}

export type ExerciseStep = QuizStep | FillStep | OrderStep | InputStep;
/** Steps that are read, not answered: theory and «На компьютере». */
export type InfoStep = TheoryStep | PracticeStep;
export type Step = InfoStep | ExerciseStep;

export function isExercise(step: Step): step is ExerciseStep {
  return step.type !== "theory" && step.type !== "practice";
}

export interface Lesson {
  id: string;
  courseId: CourseId;
  unitId: string;
  title: string;
  description: string;
  emoji: string;
  xp: number;
  steps: Step[];
}

export interface Term {
  term: string;
  meaning: string;
  example?: string;
}

export interface CourseContent {
  units: Unit[];
  lessons: Lesson[];
  terms: Term[];
}

/** A step inside a running session, tagged with where it came from. */
export interface SessionStep {
  key: string;
  lessonId: string;
  courseId: CourseId;
  step: Step;
}
