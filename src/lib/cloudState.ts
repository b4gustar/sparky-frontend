import type { AvatarFrame, MascotAccessory } from "@/data/shop";
import type { AvatarId } from "@/data/avatars";
import type { ArchetypeId } from "@/data/itTest";
import type { Brag, LeadRecord, PlanRequest, Reaction } from "@/store/familyStore";
import type { PortfolioItem } from "@/store/portfolioStore";
import type { DailyRecord, DayStat, LessonRecord, TestRecord } from "@/store/progressStore";
import type { GiftOrder, SparkTx, TxKind, Withdrawal } from "@/store/walletStore";
import type { CourseId, PlanId } from "@/types/learning";

// The student's state as it is saved in the account (Supabase `student_state`, see
// src/app/api/state+api.ts): progress, wallet, profile, course, portfolio and the family identity.
// Shared by the app and the API route, so only type imports here. Mentor chat and the sound
// switch stay on the device.

export const CLOUD_STATE_VERSION = 1;
/** Max size of a saved state (bytes of JSON). A real one is ~20–150 KB. */
export const CLOUD_STATE_MAX_BYTES = 512 * 1024;

export interface CloudProgress {
  totalXp: number;
  dailyGoal: number;
  daily: DailyRecord;
  days: Record<string, DayStat>;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  streakFreezes: number;
  completedLessons: Record<string, LessonRecord>;
  tests: Record<string, TestRecord>;
  mistakes: string[];
  answered: number;
  correct: number;
  /** When progress was last reset («Сбросить прогресс»): a newer reset wins over older progress. */
  resetAt: string | null;
}

export interface CloudWallet {
  balance: number;
  month: string;
  earnedThisMonth: number;
  totalEarned: number;
  rewarded: Record<string, string>;
  history: SparkTx[];
  owned: string[];
  accessory: MascotAccessory | null;
  frame: AvatarFrame | null;
  withdrawals: Withdrawal[];
  orders: GiftOrder[];
  usedReferral: string | null;
}

export interface CloudProfile {
  avatar: AvatarId | null;
  archetype: ArchetypeId | null;
  archetypeAt: string | null;
  mentorQuestions: number;
  seenMedals: string[];
  weeklyHours: number | null;
  planStartedAt: string | null;
}

export interface CloudFamily {
  familyId: string | null;
  familySecret: string | null;
  childName: string | null;
  schoolCode: string | null;
  plan: PlanId;
  paidUntil: string | null;
  requests: PlanRequest[];
  lead: LeadRecord | null;
  brags: Brag[];
  /** Last known parent link of this identity: decides which identity to keep when two devices meet. */
  parent: { linked: boolean; name: string | null };
}

export interface CloudState {
  v: typeof CLOUD_STATE_VERSION;
  progress: CloudProgress;
  wallet: CloudWallet;
  profile: CloudProfile;
  course: { selectedCourse: CourseId | null };
  portfolio: { items: PortfolioItem[] };
  family: CloudFamily;
}

export const emptyDaily = (date = ""): DailyRecord => ({ date, xp: 0, lessons: 0, mentor: false, cards: false });

/** A state with nothing in it — the base of a merge when this device has never synced. */
export function emptyCloudState(): CloudState {
  return {
    v: CLOUD_STATE_VERSION,
    progress: {
      totalXp: 0,
      dailyGoal: 20,
      daily: emptyDaily(),
      days: {},
      streak: 0,
      bestStreak: 0,
      lastActiveDate: null,
      streakFreezes: 0,
      completedLessons: {},
      tests: {},
      mistakes: [],
      answered: 0,
      correct: 0,
      resetAt: null,
    },
    wallet: {
      balance: 0,
      month: "",
      earnedThisMonth: 0,
      totalEarned: 0,
      rewarded: {},
      history: [],
      owned: [],
      accessory: null,
      frame: null,
      withdrawals: [],
      orders: [],
      usedReferral: null,
    },
    profile: {
      avatar: null,
      archetype: null,
      archetypeAt: null,
      mentorQuestions: 0,
      seenMedals: [],
      weeklyHours: null,
      planStartedAt: null,
    },
    course: { selectedCourse: null },
    portfolio: { items: [] },
    family: {
      familyId: null,
      familySecret: null,
      childName: null,
      schoolCode: null,
      plan: "start",
      paidUntil: null,
      requests: [],
      lead: null,
      brags: [],
      parent: { linked: false, name: null },
    },
  };
}

/** JSON with sorted keys: two equal states always give the same string. */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) return v;
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(v).sort()) sorted[k] = (v as Record<string, unknown>)[k];
    return sorted;
  });
}

// ---------- Shape check ----------
// The server stores only what passes here (unknown fields are dropped, lists are capped), and the
// app runs a loaded state through it too, so a broken row can't break the stores.

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : null);
const num = (v: unknown, max = 1e9, min = 0) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min);
const int = (v: unknown, max = 1e9, min = 0) => Math.round(num(v, max, min));
const bool = (v: unknown) => v === true;
const str = (v: unknown, max = 200): string | null => (typeof v === "string" && v.length <= max ? v : null);
const strOr = (v: unknown, fallback: string, max = 200) => str(v, max) ?? fallback;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (v: unknown) => (typeof v === "string" && DAY.test(v) ? v : null);
const KEY_MAX = 160;

function list<T>(v: unknown, item: (raw: Raw) => T | null, max: number): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const raw of v) {
    const o = obj(raw);
    const parsed = o ? item(o) : null;
    if (parsed) out.push(parsed);
    if (out.length >= max) break;
  }
  return out;
}

function strings(v: unknown, max: number, len = KEY_MAX): string[] {
  if (!Array.isArray(v)) return [];
  return Array.from(new Set(v.filter((s): s is string => typeof s === "string" && s.length > 0 && s.length <= len))).slice(0, max);
}

function record<T>(v: unknown, item: (raw: unknown) => T | null, max: number): Record<string, T> {
  const o = obj(v);
  const out: Record<string, T> = {};
  if (!o) return out;
  let n = 0;
  for (const [key, raw] of Object.entries(o)) {
    if (key.length === 0 || key.length > KEY_MAX) continue;
    const parsed = item(raw);
    if (parsed === null) continue;
    out[key] = parsed;
    if (++n >= max) break;
  }
  return out;
}

const PLANS: PlanId[] = ["start", "standard", "pro", "max"];
const TX_KINDS: TxKind[] = ["lesson", "test", "project", "bonus", "shop", "withdraw", "refund"];
const REACTIONS: Reaction[] = ["heart", "clap", "fire"];
const oneOf = <T extends string>(v: unknown, values: readonly T[]): T | null => (values.includes(v as T) ? (v as T) : null);

function sanitizeProgress(raw: unknown): CloudProgress {
  const p = obj(raw) ?? {};
  const d = obj(p.daily) ?? {};
  return {
    totalXp: int(p.totalXp),
    dailyGoal: typeof p.dailyGoal === "number" ? int(p.dailyGoal, 1000, 1) : 20,
    daily: {
      date: day(d.date) ?? "",
      xp: int(d.xp),
      lessons: int(d.lessons),
      mentor: bool(d.mentor),
      cards: bool(d.cards),
    },
    days: record(
      p.days,
      (v) => {
        const s = obj(v);
        return s ? { xp: int(s.xp), lessons: int(s.lessons), minutes: int(s.minutes), tests: int(s.tests) } : null;
      },
      400,
    ),
    streak: int(p.streak, 100_000),
    bestStreak: int(p.bestStreak, 100_000),
    lastActiveDate: day(p.lastActiveDate),
    streakFreezes: int(p.streakFreezes, 1000),
    completedLessons: record(
      p.completedLessons,
      (v) => {
        const l = obj(v);
        const completedAt = l && str(l.completedAt, 40);
        return l && completedAt ? { completedAt, accuracy: num(l.accuracy, 1), xp: int(l.xp, 100_000) } : null;
      },
      3000,
    ),
    tests: record(
      p.tests,
      (v) => {
        const t = obj(v);
        return t ? { bestScore: num(t.bestScore, 1), passed: bool(t.passed), passedAt: str(t.passedAt, 40), attempts: int(t.attempts, 100_000) } : null;
      },
      1000,
    ),
    mistakes: strings(p.mistakes, 3000),
    answered: int(p.answered),
    correct: int(p.correct),
    resetAt: str(p.resetAt, 40),
  };
}

function sanitizeWallet(raw: unknown): CloudWallet {
  const w = obj(raw) ?? {};
  return {
    balance: int(w.balance),
    month: str(w.month, 7) ?? "",
    earnedThisMonth: int(w.earnedThisMonth),
    totalEarned: int(w.totalEarned),
    rewarded: record(w.rewarded, (v) => str(v, 40), 5000),
    history: list(
      w.history,
      (t): SparkTx | null => {
        const id = str(t.id, 64);
        const kind = oneOf(t.kind, TX_KINDS);
        const date = str(t.date, 40);
        if (!id || !kind || !date) return null;
        const ref = str(t.ref, KEY_MAX);
        return { id, kind, amount: int(t.amount, 1e9, -1e9), title: strOr(t.title, "", 200), date, ...(ref ? { ref } : {}) };
      },
      200,
    ),
    owned: strings(w.owned, 200, 64),
    accessory: str(w.accessory, 32) as MascotAccessory | null,
    frame: str(w.frame, 32) as AvatarFrame | null,
    withdrawals: list(
      w.withdrawals,
      (r): Withdrawal | null => {
        const id = str(r.id, 64);
        const status = oneOf(r.status, ["pending", "approved", "declined"] as const);
        const createdAt = str(r.createdAt, 40);
        if (!id || !status || !createdAt) return null;
        const decidedAt = str(r.decidedAt, 40);
        return { id, amount: int(r.amount), status, createdAt, ...(decidedAt ? { decidedAt } : {}) };
      },
      300,
    ),
    orders: list(
      w.orders,
      (o): GiftOrder | null => {
        const id = str(o.id, 64);
        const itemId = str(o.itemId, 64);
        const date = str(o.date, 40);
        if (!id || !itemId || !date) return null;
        return { id, itemId, title: strOr(o.title, "", 200), price: int(o.price), code: strOr(o.code, "", 32), date };
      },
      300,
    ),
    usedReferral: str(w.usedReferral, 64),
  };
}

function sanitizeProfile(raw: unknown): CloudProfile {
  const p = obj(raw) ?? {};
  const hours = typeof p.weeklyHours === "number" ? int(p.weeklyHours, 100) : null;
  return {
    avatar: str(p.avatar, 64) as AvatarId | null,
    archetype: str(p.archetype, 32) as ArchetypeId | null,
    archetypeAt: str(p.archetypeAt, 40),
    mentorQuestions: int(p.mentorQuestions),
    seenMedals: strings(p.seenMedals, 500, 64),
    weeklyHours: hours,
    planStartedAt: str(p.planStartedAt, 40),
  };
}

function sanitizeFamily(raw: unknown): CloudFamily {
  const f = obj(raw) ?? {};
  const familyId = str(f.familyId, 64);
  const familySecret = str(f.familySecret, 128);
  const lead = obj(f.lead);
  const leadPlan = lead && oneOf(lead.planId, PLANS);
  const leadAt = lead && str(lead.createdAt, 40);
  const parent = obj(f.parent) ?? {};
  return {
    // Both or neither: half an identity can't sign requests to the family API.
    familyId: familyId && familySecret ? familyId : null,
    familySecret: familyId && familySecret ? familySecret : null,
    childName: str(f.childName, 60),
    schoolCode: str(f.schoolCode, 40),
    plan: oneOf(f.plan, PLANS) ?? "start",
    paidUntil: str(f.paidUntil, 40),
    requests: list(
      f.requests,
      (r): PlanRequest | null => {
        const id = str(r.id, 64);
        const planId = oneOf(r.planId, PLANS);
        const createdAt = str(r.createdAt, 40);
        const status = oneOf(r.status, ["pending", "approved", "declined"] as const);
        return id && planId && createdAt && status ? { id, planId, createdAt, status } : null;
      },
      100,
    ),
    lead: leadPlan && leadAt ? { planId: leadPlan, months: int(lead.months, 120), createdAt: leadAt } : null,
    brags: list(
      f.brags,
      (b): Brag | null => {
        const id = str(b.id, 64);
        const createdAt = str(b.createdAt, 40);
        if (!id || !createdAt) return null;
        return { id, title: strOr(b.title, "", 120), emoji: strOr(b.emoji, "", 16), createdAt, reaction: oneOf(b.reaction, REACTIONS), seen: bool(b.seen) };
      },
      50,
    ),
    parent: { linked: bool(parent.linked), name: str(parent.name, 80) },
  };
}

/** A valid CloudState from untrusted JSON, or null if it isn't one at all. */
export function sanitizeCloudState(raw: unknown): CloudState | null {
  const s = obj(raw);
  if (!s || s.v !== CLOUD_STATE_VERSION) return null;
  const course = obj(s.course) ?? {};
  const portfolio = obj(s.portfolio) ?? {};
  return {
    v: CLOUD_STATE_VERSION,
    progress: sanitizeProgress(s.progress),
    wallet: sanitizeWallet(s.wallet),
    profile: sanitizeProfile(s.profile),
    course: { selectedCourse: str(course.selectedCourse, 64) as CourseId | null },
    portfolio: {
      items: list(
        portfolio.items,
        (i): PortfolioItem | null => {
          const id = str(i.id, 64);
          const createdAt = str(i.createdAt, 40);
          if (!id || !createdAt) return null;
          return {
            id,
            title: strOr(i.title, "", 200),
            description: strOr(i.description, "", 4000),
            link: str(i.link, 500),
            courseId: str(i.courseId, 64) as CourseId | null,
            projectId: str(i.projectId, 64),
            sparks: int(i.sparks),
            createdAt,
          };
        },
        300,
      ),
    },
    family: sanitizeFamily(s.family),
  };
}
