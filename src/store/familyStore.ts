import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";
import { effectivePlan, SUBSCRIPTION_MONTHS } from "@/data/plans";
import { createId } from "@/lib/date";
import { PlanId } from "@/types/learning";

// The family side of the app: the plan, the child's requests for one, the parent's lead for the
// sales team, the class code from school and the link to the parent's Telegram bot. There are no payments
// in the app: a manager grants a plan with an access code after the family pays an invoice.

export interface PlanRequest {
  id: string;
  planId: PlanId;
  createdAt: string;
  status: "pending" | "approved" | "declined";
}

/** The last request sent to the sales team (a new one is allowed after 24 hours). */
/** Access of the student's account: given in the admin panel or by a code, read from the server. */
export interface AccountGrant {
  plan: Exclude<PlanId, "start">;
  until: string;
}

export interface LeadRecord {
  planId: PlanId;
  months: number;
  createdAt: string;
}

export type Reaction = "heart" | "clap" | "fire";

export const REACTIONS: Record<Reaction, string> = { heart: "❤️", clap: "👏", fire: "🔥" };

/** «Показать родителю» (Spark_TZ 8.8): a lesson, test or medal the child is proud of. */
export interface Brag {
  id: string;
  title: string;
  emoji: string;
  createdAt: string;
  reaction: Reaction | null;
  /** The child has seen the parent's reaction. */
  seen: boolean;
}

interface FamilyState {
  plan: PlanId;
  paidUntil: string | null;
  requests: PlanRequest[];
  lead: LeadRecord | null;
  schoolCode: string | null;
  brags: Brag[];
  /** Устройство ребёнка для бота родителя: id и секрет (сервер хранит только хеш). */
  familyId: string | null;
  familySecret: string | null;
  /** Имя ребёнка для сообщений родителю. */
  childName: string | null;
  /** Родитель подключён в Telegram (по ответу сервера). */
  parent: { linked: boolean; name: string | null };
  /**
   * Тариф аккаунта с сервера (админка «Доступ ученику» или код), приходит с каждой синхронизацией.
   * Не входит в CloudState: источник — сервер, а не устройство.
   */
  accountGrant: AccountGrant | null;

  activatePlan: (plan: PlanId, months?: number) => void;
  setLead: (lead: LeadRecord) => void;
  cancelPlan: () => void;
  requestPlan: (plan: PlanId) => boolean;
  declineRequest: (id: string) => void;
  setSchoolCode: (code: string | null) => void;
  setIdentity: (familyId: string, familySecret: string) => void;
  setParent: (parent: { linked: boolean; name: string | null }) => void;
  setChildName: (name: string) => void;
  setAccountGrant: (grant: AccountGrant | null) => void;
  brag: (title: string, emoji: string) => string;
  react: (id: string, reaction: Reaction) => void;
  markReactionsSeen: () => void;
}

export const useFamilyStore = create<FamilyState>()(
  persist(
    (set, get) => ({
      plan: "start",
      paidUntil: null,
      requests: [],
      lead: null,
      schoolCode: null,
      brags: [],
      familyId: null,
      familySecret: null,
      childName: null,
      parent: { linked: false, name: null },
      accountGrant: null,

      activatePlan: (plan, months = SUBSCRIPTION_MONTHS) => {
        const until = new Date();
        until.setMonth(until.getMonth() + months);
        set((state) => ({
          plan,
          paidUntil: plan === "start" ? null : until.toISOString(),
          requests: state.requests.map((r) => (r.status === "pending" ? { ...r, status: "approved" as const } : r)),
        }));
      },

      setLead: (lead) => set({ lead }),

      cancelPlan: () => set({ plan: "start", paidUntil: null }),

      requestPlan: (plan) => {
        if (get().requests.some((r) => r.status === "pending" && r.planId === plan)) return false;
        const request: PlanRequest = { id: createId(), planId: plan, createdAt: new Date().toISOString(), status: "pending" };
        set((state) => ({ requests: [request, ...state.requests] }));
        return true;
      },

      declineRequest: (id) =>
        set((state) => ({
          requests: state.requests.map((r) => (r.id === id ? { ...r, status: "declined" as const } : r)),
        })),

      setSchoolCode: (schoolCode) => set({ schoolCode }),
      setIdentity: (familyId, familySecret) => set({ familyId, familySecret }),
      setParent: (parent) => set({ parent }),
      setChildName: (childName) => set({ childName }),
      setAccountGrant: (accountGrant) => set({ accountGrant }),

      brag: (title, emoji) => {
        const id = createId();
        set((state) => ({
          brags: [{ id, title, emoji, createdAt: new Date().toISOString(), reaction: null, seen: false }, ...state.brags].slice(0, 30),
        }));
        return id;
      },
      react: (id, reaction) =>
        set((state) => ({ brags: state.brags.map((b) => (b.id === id ? { ...b, reaction, seen: false } : b)) })),
      markReactionsSeen: () => set((state) => ({ brags: state.brags.map((b) => (b.reaction ? { ...b, seen: true } : b)) })),
    }),
    {
      name: persistKey("family"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);

const PLAN_RANK: Record<PlanId, number> = { start: 0, standard: 1, pro: 2, max: 3 };

/** The family's plan: the one on the device (code) or the account's (admin panel), whichever is higher. */
export function familyPlan(state: Pick<FamilyState, "plan" | "accountGrant">): PlanId {
  const grant = state.accountGrant;
  const granted: PlanId = grant && new Date(grant.until).getTime() > Date.now() ? grant.plan : "start";
  return PLAN_RANK[granted] > PLAN_RANK[state.plan] ? granted : state.plan;
}

/** The plan to check access and rewards against (see effectivePlan). */
export function usePlan(): PlanId {
  const plan = useFamilyStore((s) => s.plan);
  const accountGrant = useFamilyStore((s) => s.accountGrant);
  return effectivePlan(familyPlan({ plan, accountGrant }));
}

const LEAD_COOLDOWN_MS = 24 * 60 * 60 * 1000;

/** The lead sent less than 24 hours ago, if any — the form shows its status instead of a new one. */
export function recentLead(lead: LeadRecord | null): LeadRecord | null {
  return lead && Date.now() - new Date(lead.createdAt).getTime() < LEAD_COOLDOWN_MS ? lead : null;
}
