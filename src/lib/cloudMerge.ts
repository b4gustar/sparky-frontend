import type { SparkTx, Withdrawal, WithdrawalStatus } from "@/store/walletStore";

import {
  type CloudFamily,
  type CloudProfile,
  type CloudProgress,
  type CloudState,
  type CloudWallet,
  emptyCloudState,
  emptyDaily,
  stableJson,
} from "./cloudState";

// Merges the state on this device (local) with the one saved in the account (remote).
// `base` is the state both sides had at this device's last sync (null — never synced here):
//   • counters (XP, Спарки, answers) add up what each side gained since the base: remote + (local − base);
//   • sets (lessons, tests, keys, purchases) are unions; lists with deletions (mistakes, portfolio)
//     drop what one side removed since the base;
//   • a reward key, a declined withdrawal or the referral bonus paid on both sides since the base
//     is paid once: the second payment is taken back;
//   • single fields (avatar, course, goal) keep the side that changed them since the base;
//     without a base the account wins.

const TX_MATCH_MS = 2000;
const MAX_HISTORY = 100;
const MAX_BRAGS = 30;

/** remote + (local − base), never below zero. */
const add = (local: number, remote: number, base: number) => Math.max(0, remote + local - base);

function pick<T>(local: T, remote: T, base: T, hasBase: boolean): T {
  if (!hasBase) return remote ?? local;
  return stableJson(local) !== stableJson(base) ? local : remote;
}

const later = (a: string | null, b: string | null) => ((a ?? "") >= (b ?? "") ? a : b);
const earlier = (a: string | null, b: string | null) => (!a ? b : !b ? a : a <= b ? a : b);

function byId<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((item) => [item.id, item]));
}

/** Union by id; `choose` resolves an id present on both sides. */
function unionById<T extends { id: string }>(local: T[], remote: T[], choose: (l: T, r: T) => T): T[] {
  const out = byId(remote);
  for (const item of local) {
    const other = out.get(item.id);
    out.set(item.id, other ? choose(item, other) : item);
  }
  return Array.from(out.values());
}

/** 3-way merge of a set: keeps remote minus what local deleted since base, plus what local added. */
function mergeSet(local: string[], remote: string[], base: string[]): string[] {
  const l = new Set(local);
  const b = new Set(base);
  const out = new Set(remote.filter((x) => !(b.has(x) && !l.has(x))));
  for (const x of local) if (!b.has(x)) out.add(x);
  return Array.from(out);
}

function mergeListById<T extends { id: string }>(local: T[], remote: T[], base: T[]): T[] {
  const l = byId(local);
  const r = byId(remote);
  const ids = mergeSet(Array.from(l.keys()), Array.from(r.keys()), base.map((i) => i.id));
  return ids.map((id) => l.get(id) ?? r.get(id)!);
}

const dayNumber = (key: string) => Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10))) / 864e5;
const monthOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// ---------- Progress ----------

/** Streak of two devices: if the earlier run touches the later one, they join. */
function mergeStreak(l: CloudProgress, r: CloudProgress): { streak: number; lastActiveDate: string | null } {
  if (!l.lastActiveDate) return { streak: r.streak, lastActiveDate: r.lastActiveDate };
  if (!r.lastActiveDate) return { streak: l.streak, lastActiveDate: l.lastActiveDate };
  if (l.lastActiveDate === r.lastActiveDate) return { streak: Math.max(l.streak, r.streak), lastActiveDate: l.lastActiveDate };
  const [late, early] = l.lastActiveDate > r.lastActiveDate ? [l, r] : [r, l];
  const gap = dayNumber(late.lastActiveDate!) - dayNumber(early.lastActiveDate!);
  const streak = gap <= late.streak ? Math.max(late.streak, gap + early.streak) : late.streak;
  return { streak, lastActiveDate: late.lastActiveDate };
}

function mergeProgress(l: CloudProgress, r: CloudProgress, b: CloudProgress, hasBase: boolean): CloudProgress {
  // A reset on one side wins over progress the other side made before it saw the reset.
  const lReset = l.resetAt ?? "";
  const rReset = r.resetAt ?? "";
  if (rReset > lReset) return r;
  if (lReset > rReset) return l;

  let daily = l.daily.date >= r.daily.date ? l.daily : r.daily;
  if (l.daily.date === r.daily.date) {
    const bd = b.daily.date === l.daily.date ? b.daily : emptyDaily(l.daily.date);
    daily = {
      date: l.daily.date,
      xp: add(l.daily.xp, r.daily.xp, bd.xp),
      lessons: add(l.daily.lessons, r.daily.lessons, bd.lessons),
      mentor: l.daily.mentor || r.daily.mentor,
      cards: l.daily.cards || r.daily.cards,
    };
  }

  const days: CloudProgress["days"] = {};
  for (const date of new Set([...Object.keys(l.days), ...Object.keys(r.days)])) {
    const zero = { xp: 0, lessons: 0, minutes: 0, tests: 0 };
    const [ld, rd, bd] = [l.days[date] ?? zero, r.days[date] ?? zero, b.days[date] ?? zero];
    days[date] = {
      xp: add(ld.xp, rd.xp, bd.xp),
      lessons: add(ld.lessons, rd.lessons, bd.lessons),
      minutes: add(ld.minutes, rd.minutes, bd.minutes),
      tests: add(ld.tests, rd.tests, bd.tests),
    };
  }

  const completedLessons = { ...r.completedLessons };
  for (const [id, rec] of Object.entries(l.completedLessons)) {
    const other = completedLessons[id];
    if (!other || rec.completedAt > other.completedAt) completedLessons[id] = rec;
  }

  const tests = { ...r.tests };
  for (const [id, lt] of Object.entries(l.tests)) {
    const rt = tests[id];
    tests[id] = rt
      ? {
          bestScore: Math.max(lt.bestScore, rt.bestScore),
          passed: lt.passed || rt.passed,
          passedAt: earlier(lt.passedAt, rt.passedAt),
          attempts: add(lt.attempts, rt.attempts, b.tests[id]?.attempts ?? 0),
        }
      : lt;
  }

  const { streak, lastActiveDate } = mergeStreak(l, r);
  return {
    totalXp: add(l.totalXp, r.totalXp, b.totalXp),
    dailyGoal: pick(l.dailyGoal, r.dailyGoal, b.dailyGoal, hasBase),
    daily,
    days,
    streak,
    bestStreak: Math.max(l.bestStreak, r.bestStreak, streak),
    lastActiveDate,
    streakFreezes: add(l.streakFreezes, r.streakFreezes, b.streakFreezes),
    completedLessons,
    tests,
    mistakes: mergeSet(l.mistakes, r.mistakes, b.mistakes),
    answered: add(l.answered, r.answered, b.answered),
    correct: add(l.correct, r.correct, b.correct),
    resetAt: l.resetAt,
  };
}

// ---------- Wallet ----------

/** The history entry of a reward: by its key, or (older entries) by the time it was paid. */
function rewardTx(w: CloudWallet, key: string): SparkTx | null {
  const tagged = w.history.find((t) => t.ref === key);
  if (tagged) return tagged;
  const paidAt = Date.parse(w.rewarded[key] ?? "");
  if (!Number.isFinite(paidAt)) return null;
  let best: SparkTx | null = null;
  for (const t of w.history) {
    const diff = Math.abs(Date.parse(t.date) - paidAt);
    if (t.amount > 0 && !t.ref && diff <= TX_MATCH_MS && (!best || diff < Math.abs(Date.parse(best.date) - paidAt))) best = t;
  }
  return best;
}

function refundTx(w: CloudWallet, request: Withdrawal): SparkTx | null {
  const decidedAt = Date.parse(request.decidedAt ?? "");
  return (
    w.history.find((t) => t.ref === `refund:${request.id}`) ??
    w.history.find((t) => t.kind === "refund" && !t.ref && Math.abs(Date.parse(t.date) - decidedAt) <= TX_MATCH_MS) ??
    null
  );
}

const referralTx = (w: CloudWallet) => w.history.find((t) => t.ref === "referral" || (t.kind === "bonus" && t.title === "Бонус за код друга")) ?? null;

const decided = (status: WithdrawalStatus) => status !== "pending";

function mergeWallet(l: CloudWallet, r: CloudWallet, b: CloudWallet, hasBase: boolean): CloudWallet {
  const month = l.month > r.month ? l.month : r.month;
  const thisMonth = (w: CloudWallet) => (w.month === month ? w.earnedThisMonth : 0);
  let balance = r.balance + l.balance - b.balance;
  let totalEarned = r.totalEarned + l.totalEarned - b.totalEarned;
  let earned = thisMonth(r) + thisMonth(l) - thisMonth(b);
  const drop = new Set<string>();
  const takeBack = (t: SparkTx, income: boolean) => {
    drop.add(t.id);
    balance -= t.amount;
    if (!income) return;
    totalEarned -= t.amount;
    if (monthOf(t.date) === month) earned -= t.amount;
  };

  // The same reward paid on both sides: keep one payment.
  const rewarded = { ...l.rewarded };
  for (const [key, paidAt] of Object.entries(r.rewarded)) {
    if (!rewarded[key]) {
      rewarded[key] = paidAt;
      continue;
    }
    if (b.rewarded[key]) continue;
    const t = rewardTx(l, key) ?? rewardTx(r, key);
    if (t) takeBack(t, true);
    rewarded[key] = paidAt;
  }

  // A withdrawal declined on both sides was refunded twice.
  const baseWithdrawals = byId(b.withdrawals);
  const remoteWithdrawals = byId(r.withdrawals);
  for (const w of l.withdrawals) {
    const other = remoteWithdrawals.get(w.id);
    if (w.status !== "declined" || other?.status !== "declined" || baseWithdrawals.get(w.id)?.status === "declined") continue;
    const t = refundTx(l, w) ?? refundTx(r, other);
    if (t) takeBack(t, false);
    else balance -= w.amount;
  }

  // The friend's-code bonus is once per student.
  if (l.usedReferral && r.usedReferral && !b.usedReferral) {
    const t = referralTx(l) ?? referralTx(r);
    if (t) takeBack(t, true);
  }

  const history = unionById(l.history, r.history, (x) => x)
    .filter((t) => !drop.has(t.id))
    .sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0))
    .slice(0, MAX_HISTORY);

  return {
    balance: Math.max(0, balance),
    month,
    earnedThisMonth: Math.max(0, earned),
    totalEarned: Math.max(0, totalEarned),
    rewarded,
    history,
    owned: Array.from(new Set([...r.owned, ...l.owned])),
    accessory: pick(l.accessory, r.accessory, b.accessory, hasBase),
    frame: pick(l.frame, r.frame, b.frame, hasBase),
    withdrawals: unionById(l.withdrawals, r.withdrawals, (x, y) => (decided(x.status) || !decided(y.status) ? x : y)).sort((x, y) =>
      x.createdAt < y.createdAt ? 1 : -1,
    ),
    orders: unionById(l.orders, r.orders, (x) => x).sort((x, y) => (x.date < y.date ? 1 : -1)),
    usedReferral: r.usedReferral ?? l.usedReferral,
  };
}

// ---------- Profile, family ----------

function mergeProfile(l: CloudProfile, r: CloudProfile, b: CloudProfile, hasBase: boolean): CloudProfile {
  const archetype = (l.archetypeAt ?? "") > (r.archetypeAt ?? "") ? l : r;
  return {
    avatar: pick(l.avatar, r.avatar, b.avatar, hasBase),
    archetype: archetype.archetype ?? l.archetype,
    archetypeAt: archetype.archetype ? archetype.archetypeAt : l.archetypeAt,
    mentorQuestions: add(l.mentorQuestions, r.mentorQuestions, b.mentorQuestions),
    seenMedals: Array.from(new Set([...r.seenMedals, ...l.seenMedals])),
    weeklyHours: pick(l.weeklyHours, r.weeklyHours, b.weeklyHours, hasBase),
    planStartedAt: earlier(l.planStartedAt, r.planStartedAt),
  };
}

function mergeFamily(l: CloudFamily, r: CloudFamily, b: CloudFamily, hasBase: boolean): CloudFamily {
  // The identity the parent's Telegram is linked to: the account's one, unless only this device's is linked.
  const keepLocalIdentity = !r.familyId || (l.familyId !== null && l.parent.linked && !r.parent.linked);
  const identity = keepLocalIdentity ? l : r;

  const planOf = (f: CloudFamily) => ({ plan: f.plan, paidUntil: f.paidUntil });
  const plan = hasBase
    ? pick(planOf(l), planOf(r), planOf(b), true)
    : later(l.paidUntil, r.paidUntil) === l.paidUntil && l.paidUntil
      ? planOf(l)
      : planOf(r);

  return {
    familyId: identity.familyId,
    familySecret: identity.familySecret,
    childName: pick(l.childName, r.childName, b.childName, hasBase),
    schoolCode: pick(l.schoolCode, r.schoolCode, b.schoolCode, hasBase),
    plan: plan.plan,
    paidUntil: plan.paidUntil,
    requests: unionById(l.requests, r.requests, (x, y) => (x.status !== "pending" || y.status === "pending" ? x : y)).sort((x, y) =>
      x.createdAt < y.createdAt ? 1 : -1,
    ),
    lead: !l.lead ? r.lead : !r.lead ? l.lead : l.lead.createdAt >= r.lead.createdAt ? l.lead : r.lead,
    brags: unionById(l.brags, r.brags, (x, y) =>
      y.reaction && y.reaction !== x.reaction ? y : { ...x, seen: x.reaction === y.reaction ? x.seen || y.seen : x.seen },
    )
      .sort((x, y) => (x.createdAt < y.createdAt ? 1 : -1))
      .slice(0, MAX_BRAGS),
    parent: identity.parent,
  };
}

/** The state both sides should have after a sync. Pure: doesn't touch the stores. */
export function mergeCloudState(local: CloudState, remote: CloudState, base: CloudState | null): CloudState {
  const hasBase = base !== null;
  const b = base ?? emptyCloudState();
  return {
    v: local.v,
    progress: mergeProgress(local.progress, remote.progress, b.progress, hasBase),
    wallet: mergeWallet(local.wallet, remote.wallet, b.wallet, hasBase),
    profile: mergeProfile(local.profile, remote.profile, b.profile, hasBase),
    course: { selectedCourse: pick(local.course.selectedCourse, remote.course.selectedCourse, b.course.selectedCourse, hasBase) },
    portfolio: { items: mergeListById(local.portfolio.items, remote.portfolio.items, b.portfolio.items).sort((x, y) => (x.createdAt < y.createdAt ? 1 : -1)) },
    family: mergeFamily(local.family, remote.family, b.family, hasBase),
  };
}
