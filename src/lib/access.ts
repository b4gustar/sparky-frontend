import { getCourseLessons, getLesson } from "@/data";
import { useFamilyStore } from "@/store/familyStore";
import { CourseId } from "@/types/learning";

// Free trial and full access (docs/access.md). Full access = any plan the team granted: in the admin
// panel by the account's email («Доступ ученикам», read from GET /api/state) or with an access code
// on this device. Without it the student gets a taste: the first FREE_LESSONS lessons of Python,
// the first FREE_AVATARS cats and FREE_MENTOR_QUESTIONS questions to the mentor (counted on the
// server, src/lib/server/access.ts). Everything else shows a lock that leads to /unlock.
// Like the rest of the Спарки logic this is checked in the app; the mentor limit is the server's.

export const FREE_COURSE: CourseId = "python";
export const FREE_LESSONS = 3;
export const FREE_AVATARS = 5;
/** Must match FREE_MENTOR_QUESTIONS in src/lib/server/access.ts (the server counts them). */
export const FREE_MENTOR_QUESTIONS = 5;

interface AccessState {
  plan: string;
  paidUntil: string | null;
  accountGrant: { until: string } | null;
}

const future = (iso: string | null | undefined) => {
  const t = Date.parse(iso ?? "");
  return Number.isFinite(t) && t > Date.now();
};

/** Granted by the account (admin panel) or by a code on the device, and not expired. */
export function hasFullAccess(s: AccessState): boolean {
  if (s.accountGrant && future(s.accountGrant.until)) return true;
  return s.plan !== "start" && (s.paidUntil === null || future(s.paidUntil));
}

export function useFullAccess(): boolean {
  return useFamilyStore((s) => hasFullAccess(s));
}

/** The free lessons: the first FREE_LESSONS of Python in learning order. */
export function freeLessonIds(): string[] {
  return getCourseLessons(FREE_COURSE)
    .slice(0, FREE_LESSONS)
    .map((l) => l.id);
}

export const isFreeLesson = (lessonId: string | undefined) => Boolean(lessonId) && freeLessonIds().includes(lessonId!);

export const courseOpen = (courseId: string | undefined, full: boolean) => full || courseId === FREE_COURSE;

export const lessonOpen = (lessonId: string | undefined, full: boolean) => full || isFreeLesson(lessonId);

/** True when this lesson is outside the free trial: its screens send the student to the lesson page (which shows the lock). */
export function useLessonBlocked(lessonId: string | undefined): boolean {
  const full = useFullAccess();
  return Boolean(lessonId) && !lessonOpen(lessonId, full);
}

/** A lesson's course, when the lesson exists. */
export const lessonCourse = (lessonId: string | undefined) => getLesson(lessonId)?.courseId;
