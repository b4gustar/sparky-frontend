import { getCourse, getCourseLessons, getUnits } from "@/data";
import { getCourseProjects } from "@/data/projects";
import { blockHours, ROADMAP, RoadmapBlock } from "@/data/roadmap";
import { usePortfolioStore } from "@/store/portfolioStore";
import { useProgressStore } from "@/store/progressStore";

// Прогресс по блокам плана: уроки + тест темы + проекты. Сертификат — когда пройдены
// все уроки и сдан тест (проекты добавляют процентов, но сертификат не держат).

export interface BlockProgress {
  block: RoadmapBlock;
  index: number;
  name: string;
  done: number;
  total: number;
  /** Все уроки пройдены и тест сдан. */
  certified: boolean;
  certifiedAt: string | null;
  /** Сколько часов займёт блок целиком. */
  hours: number;
}

export function useBlocks(): BlockProgress[] {
  const completed = useProgressStore((s) => s.completedLessons);
  const tests = useProgressStore((s) => s.tests);
  const portfolio = usePortfolioStore((s) => s.items);
  return ROADMAP.map((block, index) => {
    const lessons = getCourseLessons(block.courseId);
    const units = getUnits(block.courseId);
    const projects = getCourseProjects(block.courseId);
    const lessonsDone = lessons.filter((l) => completed[l.id]).length;
    const testsPassed = units.filter((u) => tests[u.id]?.passed);
    const projectsDone = projects.filter((p) => portfolio.some((i) => i.projectId === p.id)).length;
    const certified = lessons.length > 0 && lessonsDone === lessons.length && testsPassed.length === units.length;
    const certifiedAt = certified ? (testsPassed.map((u) => tests[u.id]?.passedAt).filter(Boolean).sort().at(-1) ?? null) : null;
    return {
      block,
      index,
      name: getCourse(block.courseId)?.name ?? block.courseId,
      done: lessonsDone + testsPassed.length + projectsDone,
      total: lessons.length + units.length + projects.length,
      certified,
      certifiedAt,
      hours: blockHours(lessons.length, units.length, projects.filter((p) => p.kind === "practicum").length, projects.filter((p) => p.kind === "big").length),
    };
  });
}

/** Текущий блок — первый без сертификата. */
export const currentBlock = (blocks: BlockProgress[]) => blocks.find((b) => !b.certified) ?? blocks[blocks.length - 1];
