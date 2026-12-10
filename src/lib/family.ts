import { getCourse, getCourseLessons } from "@/data";
import { rankFor } from "@/data/ranks";
import { tr } from "@/i18n/ui";
import { useCourseStore } from "@/store/courseStore";
import { Reaction, useFamilyStore } from "@/store/familyStore";
import { lastWeek, useProgressStore, visibleStreak } from "@/store/progressStore";
import { useWalletStore } from "@/store/walletStore";

import { createId } from "./date";
import { identity } from "./device";
import { apiUrl } from "./mentor";

// Связь с ботом родителя (src/app/api/family+api.ts): код привязки, прогресс после уроков,
// запросы на вывод и «Показать родителю». Решения и реакции родителя забираем опросом.

async function call<T>(method: "GET" | "POST", body?: Record<string, unknown>): Promise<{ ok: boolean; status: number; data: T }> {
  const { id, secret } = identity();
  const res = await fetch(apiUrl("/api/family"), {
    method,
    headers: { "Content-Type": "application/json", "x-family-id": id, "x-family-secret": secret },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

/** Что видит родитель: имя, курс, ранг, серия, баланс. */
function snapshot(childName?: string) {
  const p = useProgressStore.getState();
  const course = getCourse(useCourseStore.getState().selectedCourse);
  const done = course ? getCourseLessons(course.id).filter((l) => p.completedLessons[l.id]).length : 0;
  const stored = useFamilyStore.getState();
  return {
    childName: childName ?? stored.childName ?? undefined,
    course: course?.name,
    rank: rankFor(p.totalXp).rank.name,
    streak: visibleStreak(p.streak, p.lastActiveDate, p.streakFreezes),
    totalXp: p.totalXp,
    balance: useWalletStore.getState().balance,
    lessonsDone: done,
    // The server tells a live streak from a stale one by these (weekly report, src/lib/server/family.ts).
    lastActive: p.lastActiveDate ?? undefined,
    freezes: p.streakFreezes,
  };
}
const week = () => lastWeek(useProgressStore.getState().days).map(({ date, stat }) => ({ day: date, ...stat }));

export type FamilyStatus = { configured: boolean; linked?: boolean; parentName?: string | null; bot?: string | null };

/** Короткий код для бота. Имя ребёнка запоминаем — его увидит родитель. */
export async function requestLinkCode(childName: string) {
  useFamilyStore.getState().setChildName(childName);
  const r = await call<{ code?: string; bot?: string; expiresAt?: string; error?: string; configured?: boolean }>("POST", { action: "code", snapshot: snapshot(childName) });
  if (!r.ok) throw new Error(r.data.error ?? tr("Не получилось получить код. Попробуй ещё раз."));
  return r.data as { code: string; bot: string | null; expiresAt: string };
}

// What the parent's report was last sent: the days and the snapshot change after any activity
// (practice, cards, the daily goal — not only lessons), so syncFamily sends them again when they differ.
let lastSent: { body: string; at: number } | null = null;
const RESEND_MS = 6 * 60 * 60 * 1000;

function progressBody() {
  return { snapshot: snapshot(), days: week() };
}

/** Sends the snapshot and the week when they changed since the last time (or every 6 hours). */
function pushProgress(event?: Record<string, unknown>) {
  const body = progressBody();
  const key = JSON.stringify(body);
  if (!event && lastSent && lastSent.body === key && Date.now() - lastSent.at < RESEND_MS) return;
  lastSent = { body: key, at: Date.now() };
  void call("POST", { action: "sync", ...body, event }).catch(() => {
    lastSent = null;
  });
}

/** Статус привязки + решения родителя: применяем их к кошельку и «похвастаться». */
export async function syncFamily(): Promise<FamilyStatus> {
  const r = await call<FamilyStatus & { requests?: { id: string; kind: string; status: string; reaction: Reaction | null }[] }>("GET");
  if (!r.ok || !r.data.configured) return { configured: false };
  const family = useFamilyStore.getState();
  family.setParent({ linked: Boolean(r.data.linked), name: r.data.parentName ?? null });
  if (r.data.linked) pushProgress();
  const wallet = useWalletStore.getState();
  for (const req of r.data.requests ?? []) {
    if (req.kind === "withdraw" && req.status !== "pending") wallet.decideWithdrawal(req.id, req.status === "approved");
    if (req.kind === "brag" && req.reaction) {
      const brag = family.brags.find((b) => b.id === req.id);
      if (brag && brag.reaction !== req.reaction) family.react(req.id, req.reaction);
    }
  }
  return r.data;
}

/** После урока или теста: обновляем снимок и дни; родителю уходит короткое сообщение. */
export function reportProgress(event?: { type: "lesson" | "test"; title: string; sparks?: number; score?: number; passed?: boolean }) {
  if (!useFamilyStore.getState().parent.linked) return;
  pushProgress(event);
}

/** Запрос на вывод уходит родителю с кнопками «Одобрить / Не сейчас». */
export async function sendWithdrawal(id: string, amount: number) {
  const r = await call<{ error?: string }>("POST", { action: "withdraw", id, amount, snapshot: snapshot() });
  if (!r.ok) throw new Error(r.data.error ?? tr("Не получилось отправить запрос родителю."));
}

export async function sendBrag(id: string, title: string) {
  const r = await call<{ error?: string }>("POST", { action: "brag", id, title, snapshot: snapshot() });
  if (!r.ok) throw new Error(r.data.error ?? tr("Не получилось отправить."));
}

/** «Попросить родителя» про полный доступ: родителю в Telegram — сообщение с кнопкой заявки. */
export async function askParentToUnlock(email: string | null): Promise<"sent" | "again"> {
  const r = await call<{ error?: string; again?: boolean }>("POST", { action: "unlock", id: createId(), email, snapshot: snapshot() });
  if (!r.ok) throw new Error(r.data.error ?? tr("Не получилось отправить родителю."));
  return r.data.again ? "again" : "sent";
}

export async function unlinkParent() {
  await call("POST", { action: "unlink" });
  useFamilyStore.getState().setParent({ linked: false, name: null });
}
