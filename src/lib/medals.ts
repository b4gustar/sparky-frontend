import { useMemo } from "react";

import { getCourse, getCourseLessons, LESSONS } from "@/data";
import { Medal, MEDALS, MedalId } from "@/data/medals";
import { usePortfolioStore } from "@/store/portfolioStore";
import { useProfileStore } from "@/store/profileStore";
import { useProgressStore } from "@/store/progressStore";
import { CourseId } from "@/types/learning";

export interface MedalStatus {
  medal: Medal;
  earned: boolean;
  /** Progress towards the condition, when it is countable. */
  current: number;
  target: number;
}

interface MedalInput {
  completedLessons: Record<string, { completedAt: string }>;
  tests: Record<string, { bestScore: number; passed: boolean }>;
  bestStreak: number;
  projects: number;
  mentorQuestions: number;
}

function completedCourses(completed: MedalInput["completedLessons"]): CourseId[] {
  const courses = new Set(LESSONS.filter((l) => completed[l.id]).map((l) => l.courseId));
  return [...courses].filter((id) => getCourseLessons(id).every((l) => completed[l.id]));
}

function categories(completed: MedalInput["completedLessons"]): number {
  const ids = new Set(LESSONS.filter((l) => completed[l.id]).map((l) => getCourse(l.courseId)?.category));
  ids.delete(undefined);
  return ids.size;
}

/** [current, target] for each medal that the app can check. */
function measure(input: MedalInput): Partial<Record<MedalId, [number, number]>> {
  const lessons = Object.values(input.completedLessons);
  const tests = Object.values(input.tests);
  const hours = lessons.map((l) => new Date(l.completedAt).getHours());
  return {
    "first-step": [lessons.length, 1],
    "week-fire": [input.bestStreak, 7],
    "month-fire": [input.bestStreak, 30],
    hundred: [input.bestStreak, 100],
    // Unit tests have no hints, so every passed test counts.
    "no-hints": [tests.filter((t) => t.passed).length, 10],
    "top-student": [tests.filter((t) => t.bestScore >= 1).length, 10],
    builder: [input.projects, 1],
    "project-master": [input.projects, 10],
    graduate: [completedCourses(input.completedLessons).length, 1],
    polyglot: [categories(input.completedLessons), 3],
    curious: [input.mentorQuestions, 100],
    owl: [hours.some((h) => h >= 22) ? 1 : 0, 1],
    "early-bird": [hours.some((h) => h < 7) ? 1 : 0, 1],
  };
}

export function medalStatuses(input: MedalInput): MedalStatus[] {
  const values = measure(input);
  return MEDALS.map((medal) => {
    const [current, target] = values[medal.id] ?? [0, 1];
    return { medal, earned: !medal.soon && current >= target, current: Math.min(current, target), target };
  });
}

export function useMedals(): MedalStatus[] {
  const completedLessons = useProgressStore((s) => s.completedLessons);
  const tests = useProgressStore((s) => s.tests);
  const bestStreak = useProgressStore((s) => s.bestStreak);
  const portfolio = usePortfolioStore((s) => s.items);
  const mentorQuestions = useProfileStore((s) => s.mentorQuestions);
  const projects = portfolio.filter((item) => item.projectId).length;
  return useMemo(
    () => medalStatuses({ completedLessons, tests, bestStreak, projects, mentorQuestions }),
    [completedLessons, tests, bestStreak, projects, mentorQuestions],
  );
}
