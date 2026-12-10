import { AppState } from "react-native";

import { useCourseStore } from "@/store/courseStore";
import { type AccountGrant, useFamilyStore } from "@/store/familyStore";
import { useMentorStore } from "@/store/mentorStore";
import { usePortfolioStore } from "@/store/portfolioStore";
import { useProfileStore } from "@/store/profileStore";
import { useProgressStore } from "@/store/progressStore";
import { useSyncStore } from "@/store/syncStore";
import { useWalletStore } from "@/store/walletStore";

import { mergeCloudState } from "./cloudMerge";
import { CLOUD_STATE_VERSION, CloudState, sanitizeCloudState, stableJson } from "./cloudState";
import { apiUrl } from "./mentor";

// Progress follows the Clerk account (src/app/api/state+api.ts). On sign-in and when the app comes
// back to the foreground we load the saved state and merge it with the device (src/lib/cloudMerge.ts);
// every change is uploaded a moment later. The server takes a write only on top of the revision we
// built on, so two devices never overwrite each other: on a conflict we merge again and retry.

type TokenFn = () => Promise<string | null>;

interface Session {
  userId: string;
  getToken: TokenFn;
  stopped: boolean;
  pushTimer: ReturnType<typeof setTimeout> | null;
  retryTimer: ReturnType<typeof setTimeout> | null;
  lastPull: number;
  /** The server has no Supabase/Clerk or holds a state from a newer app: don't upload. */
  disabled: boolean;
}

const PUSH_DELAY_MS = 2000;
const RETRY_MS = 30_000;
const PULL_EVERY_MS = 30_000;
const REQUEST_TIMEOUT_MS = 15_000;
/** The entry screen waits this long for the first sync, then shows what is on the device. */
const READY_TIMEOUT_MS = 8000;

let current: Session | null = null;
let queue: Promise<void> = Promise.resolve();

// ---------- Stores ⇄ CloudState ----------

function collect(): CloudState {
  const p = useProgressStore.getState();
  const w = useWalletStore.getState();
  const pr = useProfileStore.getState();
  const f = useFamilyStore.getState();
  return {
    v: CLOUD_STATE_VERSION,
    progress: {
      totalXp: p.totalXp,
      dailyGoal: p.dailyGoal,
      daily: p.daily,
      days: p.days,
      streak: p.streak,
      bestStreak: p.bestStreak,
      lastActiveDate: p.lastActiveDate,
      streakFreezes: p.streakFreezes,
      completedLessons: p.completedLessons,
      tests: p.tests,
      mistakes: p.mistakes,
      answered: p.answered,
      correct: p.correct,
      resetAt: p.resetAt ?? null,
    },
    wallet: {
      balance: w.balance,
      month: w.month,
      earnedThisMonth: w.earnedThisMonth,
      totalEarned: w.totalEarned,
      rewarded: w.rewarded,
      history: w.history,
      owned: w.owned,
      accessory: w.accessory,
      frame: w.frame,
      withdrawals: w.withdrawals,
      orders: w.orders,
      usedReferral: w.usedReferral,
    },
    profile: {
      avatar: pr.avatar,
      archetype: pr.archetype,
      archetypeAt: pr.archetypeAt,
      mentorQuestions: pr.mentorQuestions,
      seenMedals: pr.seenMedals,
      weeklyHours: pr.weeklyHours,
      planStartedAt: pr.planStartedAt,
    },
    course: { selectedCourse: useCourseStore.getState().selectedCourse },
    portfolio: { items: usePortfolioStore.getState().items },
    family: {
      familyId: f.familyId,
      familySecret: f.familySecret,
      childName: f.childName,
      schoolCode: f.schoolCode,
      plan: f.plan,
      paidUntil: f.paidUntil,
      requests: f.requests,
      lead: f.lead,
      brags: f.brags,
      parent: f.parent,
    },
  };
}

/** Puts a merged state into the stores (only the parts that changed, to spare re-renders). */
function apply(next: CloudState, prev: CloudState) {
  const changed = (key: keyof CloudState) => stableJson(next[key]) !== stableJson(prev[key]);
  if (changed("progress")) useProgressStore.setState({ ...next.progress });
  if (changed("wallet")) useWalletStore.setState({ ...next.wallet });
  if (changed("profile")) useProfileStore.setState({ ...next.profile });
  if (changed("course")) useCourseStore.setState({ selectedCourse: next.course.selectedCourse });
  if (changed("portfolio")) usePortfolioStore.setState({ items: next.portfolio.items });
  if (changed("family")) useFamilyStore.setState({ ...next.family });
}

/** Another student signs in on this device: start from a clean slate, not from their progress. */
function resetDevice() {
  // Device settings stay with the device, not with the student.
  const { soundOn, mutedSounds, vibrationOn } = useProfileStore.getState();
  for (const store of [useProgressStore, useWalletStore, useProfileStore, useCourseStore, usePortfolioStore, useFamilyStore, useMentorStore]) {
    (store.setState as (state: unknown, replace: true) => void)(store.getInitialState(), true);
  }
  useProfileStore.setState({ soundOn, mutedSounds, vibrationOn });
}

// ---------- Server ----------

interface StateResponse {
  configured?: boolean;
  /** The account's plan from the admin panel or a code (see src/lib/server/access.ts). */
  grant?: unknown;
  state?: unknown;
  rev?: number;
  conflict?: boolean;
  ok?: boolean;
  error?: string;
}

async function call(s: Session, method: "GET" | "PUT", body?: { state: CloudState; rev: number }) {
  const token = await s.getToken();
  if (!token) throw new Error("no session token");
  // A hung request would block the queue: give up after a while and retry later.
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(apiUrl("/api/state"), {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: abort.signal,
    });
    const data = (await res.json().catch(() => ({}))) as StateResponse;
    return { status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

/** The account's state from a response; `undefined` — there is one, but this app can't read it. */
function remoteOf(data: StateResponse): CloudState | null | undefined {
  if (data.state === null || data.state === undefined) return null;
  return sanitizeCloudState(data.state) ?? undefined;
}

/**
 * Brings the device and the account together. `remote` — the account's state if we just loaded it
 * (null: nothing saved yet); `undefined` — upload local changes on top of what we synced last.
 */
async function reconcile(s: Session, remote: CloudState | null | undefined, rev: number) {
  for (let attempt = 0; attempt < 4; attempt++) {
    if (s.stopped || s.disabled) return;
    const sync = useSyncStore.getState();
    const local = collect();
    let next = local;
    if (remote) {
      next = mergeCloudState(local, remote, sync.base);
      apply(next, local);
      // From here the device builds on this server version.
      useSyncStore.setState({ base: remote, rev });
      if (stableJson(next) === stableJson(remote)) return;
    } else if (sync.base && sync.rev === rev && stableJson(local) === stableJson(sync.base)) {
      return;
    }

    const put = await call(s, "PUT", { state: next, rev });
    if (put.status === 200 && typeof put.data.rev === "number") {
      useSyncStore.setState({ base: next, rev: put.data.rev });
      return;
    }
    if (put.status === 409) {
      const fresh = remoteOf(put.data);
      if (fresh === undefined) {
        s.disabled = true;
        return;
      }
      remote = fresh;
      rev = put.data.rev ?? 0;
      continue;
    }
    if (put.status === 503 || put.status === 413) {
      s.disabled = true;
      return;
    }
    throw new Error(`state PUT ${put.status}`);
  }
}

async function pull(s: Session) {
  s.lastPull = Date.now();
  const got = await call(s, "GET");
  if (got.status !== 200) throw new Error(`state GET ${got.status}`);
  if (!got.data.configured) {
    s.disabled = true;
    return;
  }
  applyGrant(got.data.grant);
  const remote = remoteOf(got.data);
  if (remote === undefined) {
    // Saved by a newer version of the app: keep it intact until this one is updated.
    s.disabled = true;
    return;
  }
  s.disabled = false;
  await reconcile(s, remote, got.data.rev ?? 0);
}

/** Stores the account's plan from the server (null — none or expired). */
export function applyGrant(raw: unknown) {
  const g = raw as Partial<AccountGrant> | null | undefined;
  const grant: AccountGrant | null =
    g && (g.plan === "standard" || g.plan === "pro" || g.plan === "max") && typeof g.until === "string" ? { plan: g.plan, until: g.until } : null;
  const current = useFamilyStore.getState().accountGrant;
  if (stableJson(current) !== stableJson(grant)) useFamilyStore.getState().setAccountGrant(grant);
}

const push = (s: Session) => reconcile(s, undefined, useSyncStore.getState().rev);

/** Runs one sync step at a time; a failed step is retried later. */
function enqueue(s: Session, step: (s: Session) => Promise<void>): Promise<void> {
  const run = queue.then(async () => {
    if (s.stopped) return;
    try {
      await step(s);
    } catch (error) {
      if (__DEV__) console.warn("cloud sync:", error);
      if (!s.stopped && !s.retryTimer) {
        s.retryTimer = setTimeout(() => {
          s.retryTimer = null;
          void enqueue(s, pull);
        }, RETRY_MS);
      }
    }
  });
  queue = run;
  return run;
}

function schedulePush(s: Session) {
  if (s.stopped || s.disabled) return;
  if (s.pushTimer) clearTimeout(s.pushTimer);
  s.pushTimer = setTimeout(() => {
    s.pushTimer = null;
    void enqueue(s, push);
  }, PUSH_DELAY_MS);
}

// ---------- Public ----------

/** Starts syncing the signed-in user's progress; returns a stop function. */
export function startCloudSync(userId: string, getToken: TokenFn): () => void {
  const s: Session = { userId, getToken, stopped: false, pushTimer: null, retryTimer: null, lastPull: 0, disabled: false };
  current = s;

  const sync = useSyncStore.getState();
  if (sync.owner !== userId) {
    // Progress from before the sync existed belongs to whoever signs in first; someone else's — never.
    if (sync.owner !== null) resetDevice();
    useSyncStore.setState({ owner: userId, base: null, rev: 0 });
  }

  const ready = () => {
    if (!s.stopped) useSyncStore.setState({ readyFor: userId });
  };
  const readyTimer = setTimeout(ready, READY_TIMEOUT_MS);
  void enqueue(s, pull).finally(() => {
    clearTimeout(readyTimer);
    ready();
  });

  const stores = [useProgressStore, useWalletStore, useProfileStore, useCourseStore, usePortfolioStore, useFamilyStore];
  const unsubscribe = stores.map((store) => (store.subscribe as (listener: () => void) => () => void)(() => schedulePush(s)));
  const appState = AppState.addEventListener("change", (state) => {
    if (state === "active" && Date.now() - s.lastPull > PULL_EVERY_MS) void enqueue(s, pull);
    if (state === "background" || state === "inactive") void flushCloudSync();
  });

  return () => {
    s.stopped = true;
    clearTimeout(readyTimer);
    if (s.pushTimer) clearTimeout(s.pushTimer);
    if (s.retryTimer) clearTimeout(s.retryTimer);
    unsubscribe.forEach((fn) => fn());
    appState.remove();
    if (current === s) current = null;
    useSyncStore.setState({ readyFor: null });
  };
}

/** Uploads pending changes now (before signing out or when the app goes to the background). */
export async function flushCloudSync(timeoutMs = 5000): Promise<void> {
  const s = current;
  if (!s || s.stopped || s.disabled) return;
  if (s.pushTimer) {
    clearTimeout(s.pushTimer);
    s.pushTimer = null;
  }
  await Promise.race([enqueue(s, push), new Promise((resolve) => setTimeout(resolve, timeoutMs))]);
}
