import { getTerms } from "@/data";
import { CodeLang, Lesson, Term } from "@/types/learning";

import { correctAnswerText } from "./exercise";

// «Конспект» — a lesson summary built from its theory steps, a few self-check questions
// and the dictionary terms the lesson talks about.

export interface NoteSection {
  title: string;
  text: string;
  code?: string;
  lang?: CodeLang;
  tip?: string;
}

export interface NoteCheck {
  question: string;
  answer: string;
  explanation: string;
  isCode: boolean;
}

export interface LessonNotes {
  sections: NoteSection[];
  checks: NoteCheck[];
  terms: Term[];
}

const MAX_CHECKS = 4;
const MAX_TERMS = 6;

/** "print()" → "print", "Строка (str)" → "строка". */
function termKey(term: string): string {
  return term
    .replace(/\(.*?\)/g, "")
    .replace(/[<>/]/g, "")
    .trim()
    .toLowerCase();
}

const WORD = "a-z0-9_а-яёәғқңөұүһі";

/**
 * The lesson mentions the term: it starts a word (so «int» isn't found in «print», «get» in
 * «together»); short Latin keys like «for», «int», «if» must be the whole word, others may take a
 * Russian or Kazakh ending («тег» → «тегі»).
 */
function mentions(haystack: string, key: string): boolean {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const end = key.length <= 3 && /^[a-z0-9_]+$/.test(key) ? `(?![${WORD}])` : "";
  return new RegExp(`(^|[^${WORD}])${escaped}${end}`).test(haystack);
}

export function buildNotes(lesson: Lesson): LessonNotes {
  const sections: NoteSection[] = [];
  const checks: NoteCheck[] = [];
  let corpus = `${lesson.title} ${lesson.description}`;

  for (const step of lesson.steps) {
    if (step.type === "theory") {
      sections.push({ title: step.title, text: step.text, code: step.code, lang: step.lang, tip: step.tip });
      corpus += ` ${step.text} ${step.code ?? ""}`;
    } else if (step.type === "practice") {
      // «На компьютере» goes to the notes too: the summary is what a student opens at the computer.
      const tasks = step.tasks.map((t, i) => `${i + 1}. ${t}`).join("\n");
      sections.push({ title: `💻 ${step.title}`, text: `${step.text}\n\n${tasks}`, code: step.code, lang: step.lang, tip: step.result });
      corpus += ` ${step.text} ${step.code ?? ""}`;
    } else if (checks.length < MAX_CHECKS) {
      checks.push({
        question: step.question,
        answer: correctAnswerText(step),
        explanation: step.explanation,
        isCode: step.type === "order" || step.type === "fill",
      });
    }
  }

  const haystack = corpus.toLowerCase();
  const terms = getTerms(lesson.courseId)
    .filter((t) => {
      const key = termKey(t.term);
      return key.length > 1 && mentions(haystack, key);
    })
    .slice(0, MAX_TERMS);

  return { sections, checks, terms };
}
