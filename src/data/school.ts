// Facts about the offline school and graduates' stories. Open shell: placeholders only.

export const SCHOOL_SLOGAN = "Где учёба интереснее, чем любые игры";
export const SCHOOL_PROMISE = "Платим детям за их успехи в изучении IT-навыков!";

export const SCHOOL_FACTS = [
  { value: "1 000+", label: "выпускников (пример)" },
  { value: "3", label: "центра (пример)" },
  { value: "IT", label: "школа для детей" },
];

export interface GraduateStory {
  tag: string;
  emoji: string;
  name: string;
  age?: number;
  text: string;
}

// Open shell: example stories, not real students.
export const GRADUATE_STORIES: GraduateStory[] = [
  { tag: "Игра", emoji: "🎮", name: "Ученик А", age: 11, text: "Своя игра с уровнями и рекордом (пример)" },
  { tag: "Веб", emoji: "💎", name: "Ученица Б", age: 13, text: "Сайт с анимациями и каталогом (пример)" },
];
