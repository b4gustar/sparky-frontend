import { PlanId } from "@/types/learning";

// Tariffs: prices per month, sold as a 6-month prepaid
// subscription with a 20% discount. Any paid plan lets a student earn up to PAID_SPARK_CAP
// (4 000) Спарков a month; how they are earned — src/lib/sparks.ts.

export interface Plan {
  id: PlanId;
  name: string;
  /** Price per month in tenge, before the subscription discount. */
  price: number;
  tagline: string;
  /** How many programs of the catalog the plan opens. */
  courses: number;
  /** Max Спарков a student can earn per calendar month. */
  sparkCap: number;
  features: string[];
  popular?: boolean;
}

export const PLAN_ORDER: PlanId[] = ["start", "standard", "pro", "max"];

/** Monthly limit of Спарков on any paid plan (and for everyone while subscriptions are off). */
export const PAID_SPARK_CAP = 4000;

/**
 * The smallest withdrawal, in Спарках (= ₸): about a month and a half of study by the plan.
 * Here and not in src/lib/sparks.ts, so the server (family+api) can import it without the UI strings.
 */
export const MIN_WITHDRAWAL = 5000;

export const PLANS: Record<PlanId, Plan> = {
  start: {
    id: "start",
    name: "Старт",
    price: 0,
    tagline: "3 вводных курса, для школ",
    courses: 3,
    sparkCap: 500,
    features: ["Python, сайты и ИИ — вводные курсы", "Тесты, конспекты и видеоуроки", "Кот-наставник Sparky", "До 500 Спарков в месяц"],
  },
  standard: {
    id: "standard",
    name: "Стандарт",
    price: 14900,
    tagline: "6 курсов на выбор, портфолио",
    courses: 6,
    sparkCap: PAID_SPARK_CAP,
    features: ["6 курсов: + JavaScript, Roblox и дизайн", "Портфолио проектов", "До 4 000 Спарков в месяц", "Вывод Спарков в тенге"],
  },
  pro: {
    id: "pro",
    name: "Про",
    price: 19900,
    tagline: "12 курсов, практикумы, кабинет родителя",
    courses: 12,
    sparkCap: PAID_SPARK_CAP,
    popular: true,
    features: ["12 курсов", "Практикумы с наградой в Спарках", "Кабинет родителя с недельным отчётом", "Всё из «Стандарта»"],
  },
  max: {
    id: "max",
    name: "Макс",
    price: 29900,
    tagline: "Весь каталог, ИИ-треки, проекты",
    courses: 21,
    sparkCap: PAID_SPARK_CAP,
    features: ["Все 21 программа каталога", "ИИ-треки", "Большие проекты за 600 Спарков", "Всё из «Про»"],
  },
};

/**
 * Subscriptions are switched off for now: every family gets the whole catalog («Макс»), and the app
 * hides plans, prices and requests (/plans and /request redirect home). Set to true to bring them back.
 */
export const SUBSCRIPTIONS_ENABLED = false;

/** The plan that opens content and sets rewards: the family's own one, or «Макс» while subscriptions are off. */
export function effectivePlan(plan: PlanId): PlanId {
  return SUBSCRIPTIONS_ENABLED ? plan : "max";
}

export const SUBSCRIPTION_MONTHS = 6;
export const SUBSCRIPTION_DISCOUNT = 0.2;
/** Monthly price of the same program in the team's offline center. */
export const OFFLINE_PRICE = 120000;

export function getPlan(id: PlanId): Plan {
  return PLANS[id];
}

export function isPaidPlan(id: PlanId): boolean {
  return PLANS[id].price > 0;
}

export function planRank(id: PlanId): number {
  return PLAN_ORDER.indexOf(id);
}

/** True when `current` is `required` or a bigger plan. */
export function planIncludes(current: PlanId, required: PlanId): boolean {
  return planRank(current) >= planRank(required);
}

/** Price of a 6-month subscription with the 20% discount. */
export function subscriptionTotal(plan: Plan): number {
  return Math.round(plan.price * SUBSCRIPTION_MONTHS * (1 - SUBSCRIPTION_DISCOUNT));
}

/** Effective monthly price inside the subscription. */
export function subscriptionMonthly(plan: Plan): number {
  return Math.round(plan.price * (1 - SUBSCRIPTION_DISCOUNT));
}
