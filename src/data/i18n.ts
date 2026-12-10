import type { AvailableCourse, CourseContent, Lesson, Term } from "@/types/learning";

// Translated lessons (public/i18n/<lang>.json from `npm run i18n-build`) are applied IN PLACE to
// the content objects, so every screen — including ones that import LESSONS or AVAILABLE_COURSES
// directly — shows them after LessonLangGate remounts the app. The Russian originals are kept
// aside and put back when the language returns to Russian. Lessons that aren't translated (or
// failed the checks) simply stay Russian. Step order and ids never change, so progress, mistakes
// and rewards keep working across languages.

export interface CourseTranslation {
  name?: string;
  description?: string;
  units: Record<string, { title: string; description: string }>;
  lessons: Record<string, Lesson>;
  terms: Term[] | null;
}

export interface ContentTranslation {
  v: 1;
  lang: string;
  courses: Record<string, CourseTranslation>;
}

interface Pristine {
  courses: Map<AvailableCourse, { name: string; description: string }>;
  units: Map<object, { title: string; description: string }>;
  lessons: Map<Lesson, Pick<Lesson, "title" | "description" | "steps">>;
  terms: Map<CourseContent, Term[]>;
}

let pristine: Pristine | null = null;

function capture(content: Record<string, CourseContent>, courses: AvailableCourse[]): Pristine {
  const p: Pristine = { courses: new Map(), units: new Map(), lessons: new Map(), terms: new Map() };
  for (const c of courses) p.courses.set(c, { name: c.name, description: c.description });
  for (const c of Object.values(content)) {
    for (const u of c.units) p.units.set(u, { title: u.title, description: u.description });
    for (const l of c.lessons) p.lessons.set(l, { title: l.title, description: l.description, steps: l.steps });
    p.terms.set(c, c.terms);
  }
  return p;
}

export function applyTranslation(content: Record<string, CourseContent>, courses: AvailableCourse[], t: ContentTranslation | null): void {
  if (!pristine) {
    if (!t) return; // still Russian, nothing to undo
    pristine = capture(content, courses);
  }
  // Back to Russian first, then the new language on top.
  for (const [course, v] of pristine.courses) Object.assign(course, v);
  for (const [unit, v] of pristine.units) Object.assign(unit, v);
  for (const [lesson, v] of pristine.lessons) Object.assign(lesson, v);
  for (const [c, terms] of pristine.terms) c.terms = terms;
  if (!t) return;

  for (const course of courses) {
    const tr = t.courses[course.id];
    if (tr?.name) course.name = tr.name;
    if (tr?.description) course.description = tr.description;
  }
  for (const [id, c] of Object.entries(content)) {
    const tr = t.courses[id];
    if (!tr) continue;
    for (const unit of c.units) if (tr.units[unit.id]) Object.assign(unit, tr.units[unit.id]);
    for (const lesson of c.lessons) {
      const l = tr.lessons[lesson.id];
      // Only if the shape matches: same number and types of steps (a stale file stays unused).
      if (l && l.steps.length === lesson.steps.length && l.steps.every((s, i) => s.type === lesson.steps[i].type)) {
        Object.assign(lesson, { title: l.title, description: l.description, steps: l.steps });
      }
    }
    if (tr.terms && tr.terms.length === c.terms.length) c.terms = tr.terms;
  }
}
