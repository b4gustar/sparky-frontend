import type { LessonLang } from "@/store/lessonLangStore";

import { useActiveLessonLang } from "./activeLessonLang";

// The lesson player's own words (buttons, «Новая тема», feedback…) in the interface language, so a
// Kazakh or English lesson isn't wrapped in Russian buttons. The language comes from
// LessonLangGate (src/lib/lessonLang.tsx), like tr() in src/i18n/ui.ts.

const STRINGS = {
  ru: {
    newTopic: "Новая тема",
    gotIt: "Понятно",
    check: "Проверить",
    next: "Дальше",
    why: "Почему?",
    rightAnswer: "Правильный ответ",
    yourAnswer: "Твой ответ",
    removeLine: "Убрать строку",
    pickBlank: "Выбери, что вставить вместо пропуска:",
    orderHint: "Нажимай на строки ниже в правильном порядке",
    closeLesson: "Закрыть урок",
    exitTitle: "Выйти из урока?",
    exitText: "Прогресс этого урока не сохранится. Sparky будет ждать тебя!",
    exit: "Выйти",
    stay: "Остаться",
    onComputer: "На компьютере",
    willAppear: "Что получится",
    doneCheer: "Супер! Ты сделал это на настоящем компьютере 🎉",
    noComputer: "Нет компьютера рядом? Жми «Дальше» — этот шаг останется в конспекте урока.",
    kitCaption: "Готовый проект — скачай и запусти",
    kitLabel: "Скачать готовый проект",
    copy: "Копировать",
    copied: "Готово",
    praise: ["Отлично!", "Верно!", "Супер!", "Так держать!", "Правильно!", "Круто!"],
    encourage: ["Почти!", "Не совсем…", "Ошибка — это тоже опыт!", "Попробуем разобраться"],
  },
  kk: {
    newTopic: "Жаңа тақырып",
    gotIt: "Түсінікті",
    check: "Тексеру",
    next: "Әрі қарай",
    why: "Неге?",
    rightAnswer: "Дұрыс жауап",
    yourAnswer: "Сенің жауабың",
    removeLine: "Жолды алып тастау",
    pickBlank: "Бос орынға не қоятыныңды таңда:",
    orderHint: "Төмендегі жолдарды дұрыс ретпен бас",
    closeLesson: "Сабақты жабу",
    exitTitle: "Сабақтан шығасың ба?",
    exitText: "Бұл сабақтың прогресі сақталмайды. Sparky сені күтеді!",
    exit: "Шығу",
    stay: "Қалу",
    onComputer: "Компьютерде",
    willAppear: "Не шығады",
    doneCheer: "Керемет! Сен мұны нағыз компьютерде жасадың 🎉",
    noComputer: "Жаныңда компьютер жоқ па? «Әрі қарай» бас — бұл қадам сабақ конспектісінде қалады.",
    kitCaption: "Дайын жоба — жүктеп алып, іске қос",
    kitLabel: "Дайын жобаны жүктеп алу",
    copy: "Көшіру",
    copied: "Дайын",
    praise: ["Тамаша!", "Дұрыс!", "Керемет!", "Солай жалғастыр!", "Дәл таптың!", "Мықты!"],
    encourage: ["Сәл қалды!", "Дәл емес…", "Қате — бұл да тәжірибе!", "Бірге түсінейік"],
  },
  en: {
    newTopic: "New topic",
    gotIt: "Got it",
    check: "Check",
    next: "Next",
    why: "Why?",
    rightAnswer: "Correct answer",
    yourAnswer: "Your answer",
    removeLine: "Remove line",
    pickBlank: "Choose what goes in the blank:",
    orderHint: "Tap the lines below in the right order",
    closeLesson: "Close lesson",
    exitTitle: "Leave the lesson?",
    exitText: "This lesson's progress won't be saved. Sparky will wait for you!",
    exit: "Leave",
    stay: "Stay",
    onComputer: "On the computer",
    willAppear: "What you'll see",
    doneCheer: "Awesome! You did it on a real computer 🎉",
    noComputer: "No computer nearby? Tap “Next” — this step stays in the lesson notes.",
    kitCaption: "Ready project — download and run",
    kitLabel: "Download the ready project",
    copy: "Copy",
    copied: "Copied",
    praise: ["Great!", "Correct!", "Awesome!", "Keep it up!", "Right!", "Cool!"],
    encourage: ["Almost!", "Not quite…", "Mistakes help you learn!", "Let's figure it out"],
  },
} satisfies Record<LessonLang, Record<string, string | string[]>>;

export type LessonText = (typeof STRINGS)["ru"];

export function lessonText(lang: LessonLang): LessonText {
  return STRINGS[lang] ?? STRINGS.ru;
}

export function useLessonText(): LessonText {
  return lessonText(useActiveLessonLang());
}
