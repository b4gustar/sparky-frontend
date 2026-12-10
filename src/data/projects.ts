import { CodeLang, CourseId, Kit, PlanId } from "@/types/learning";

// Hands-on projects for the portfolio: «практикумы» (plan «Про») and big projects (plan «Макс»).
// A finished project goes to the student's portfolio and pays Спарки.

export type ProjectKind = "practicum" | "big";

export interface Project {
  id: string;
  courseId: CourseId;
  kind: ProjectKind;
  title: string;
  emoji: string;
  summary: string;
  steps: string[];
  starter?: string;
  lang?: CodeLang;
  /** The finished project to download, run and show (public/kits/, built by npm run kits). */
  download?: Kit;
}

// Open shell: the real projects aren't included — two demo projects show the screens.
export const PROJECTS: Project[] = [
  {
    id: "demo-practicum",
    courseId: "python",
    kind: "practicum",
    title: "Демо-практикум",
    emoji: "🎲",
    summary: "Пример практикума: несколько шагов, стартовый код и отметка «Готово».",
    steps: ["Прочитай задание", "Напиши код по шагам", "Запусти и проверь", "Покажи результат родителям"],
    starter: 'print("Привет, Sparky!")',
    lang: "python",
  },
  {
    id: "demo-big",
    courseId: "web",
    kind: "big",
    title: "Демо-проект",
    emoji: "🏆",
    summary: "Пример большого проекта для портфолио.",
    steps: ["Придумай идею", "Сделай первую версию", "Улучши по отзывам друзей", "Добавь в портфолио"],
    lang: "html",
  },
];

export const PROJECT_PLAN: Record<ProjectKind, PlanId> = { practicum: "pro", big: "max" };

export const PROJECT_KIND_LABEL: Record<ProjectKind, string> = {
  practicum: "Практикум",
  big: "Большой проект",
};

export function getProject(id: string | undefined): Project | undefined {
  return PROJECTS.find((p) => p.id === id);
}

export function getCourseProjects(courseId: CourseId): Project[] {
  return PROJECTS.filter((p) => p.courseId === courseId);
}
