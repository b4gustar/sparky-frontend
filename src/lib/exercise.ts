import { ExerciseStep } from "@/types/learning";

import { lessonText, type LessonText } from "./lessonText";

/**
 * The student's current answer:
 * quiz → option index, fill → chosen token, order → line indices in chosen order,
 * input → typed text.
 */
export type AnswerValue = number | string | number[] | null;

/** Compare typed answers leniently: case, extra spaces, ё/е and wrapping quotes don't matter. */
export function normalizeAnswer(value: string): string {
  return value
    .trim()
    .replace(/^["'«»`]+|["'«»`]+$/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/ё/g, "е");
}

export function isAnswerReady(step: ExerciseStep, value: AnswerValue): boolean {
  switch (step.type) {
    case "quiz":
      return typeof value === "number";
    case "fill":
      return typeof value === "string" && value.length > 0;
    case "order":
      return Array.isArray(value) && value.length === step.lines.length;
    case "input":
      return typeof value === "string" && value.trim().length > 0;
  }
}

export function isAnswerCorrect(step: ExerciseStep, value: AnswerValue): boolean {
  switch (step.type) {
    case "quiz":
      return value === step.answer;
    case "fill":
      return value === step.answer;
    case "order":
      // Compare the text of the lines, so identical lines can be swapped freely.
      return (
        Array.isArray(value) &&
        value.length === step.lines.length &&
        value.every((lineIndex, position) => step.lines[lineIndex] === step.lines[position])
      );
    case "input":
      return typeof value === "string" && step.answers.some((a) => normalizeAnswer(a) === normalizeAnswer(value));
  }
}

export function correctAnswerText(step: ExerciseStep): string {
  switch (step.type) {
    case "quiz":
      return step.options[step.answer];
    case "fill":
      return step.answer;
    case "order":
      return step.lines.join("\n");
    case "input":
      return step.answers[0];
  }
}

export function answerText(step: ExerciseStep, value: AnswerValue): string {
  if (value === null) return "—";
  switch (step.type) {
    case "quiz":
      return typeof value === "number" ? step.options[value] : "—";
    case "order":
      return Array.isArray(value) ? value.map((i) => step.lines[i]).join("\n") : "—";
    default:
      return String(value);
  }
}

/** Fisher–Yates shuffle that never returns the original order (when possible). */
export function shuffled<T>(items: T[]): T[] {
  if (items.length < 2) return [...items];
  let result: T[];
  do {
    result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
  } while (result.every((item, i) => item === items[i]));
  return result;
}

/** «Отлично!» / «Почти!» — picked by a seed, so the same answer always gets the same phrase. */
export function feedbackTitle(correct: boolean, seed: string, text: Pick<LessonText, "praise" | "encourage"> = lessonText("ru")): string {
  const list = correct ? text.praise : text.encourage;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return list[hash % list.length];
}

/** Code-looking option labels are shown in the monospace font. */
export function looksLikeCode(label: string): boolean {
  return /[()<>{}=_"'`;#[\]$]/.test(label) || /^[a-z0-9+\-*/%|&!=~.:]+$/i.test(label);
}
