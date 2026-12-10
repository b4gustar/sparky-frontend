import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { persistKey, sparkyStorage } from "@/lib/storage";
import { AvatarFrame, isCollectible, MascotAccessory, ShopItem } from "@/data/shop";
import { createId, dayKey } from "@/lib/date";
import { isDailyCapped, MIN_WITHDRAWAL, monthKey, REFERRAL_WELCOME_BONUS } from "@/lib/sparks";

import { useProgressStore } from "./progressStore";

// Спарки wallet. Each reward has a key ("lesson:py-1", "test:py-unit-1", …) and is paid once,
// so repeating a lesson (or resetting progress) never pays twice.

export type TxKind = "lesson" | "test" | "project" | "bonus" | "shop" | "withdraw" | "refund";

export interface SparkTx {
  id: string;
  kind: TxKind;
  /** Positive for income, negative for spending. */
  amount: number;
  title: string;
  date: string;
  /** What the money is for: the reward key, `refund:<withdrawal id>` or `referral` (finds doubles when devices sync). */
  ref?: string;
}

export type WithdrawalStatus = "pending" | "approved" | "declined";

export interface Withdrawal {
  id: string;
  amount: number;
  status: WithdrawalStatus;
  createdAt: string;
  decidedAt?: string;
}

export interface GiftOrder {
  id: string;
  itemId: string;
  title: string;
  price: number;
  /** Shown in a Sparky center to pick the prize up. */
  code: string;
  date: string;
}

export type BuyResult = "ok" | "no-money" | "owned";

interface WalletState {
  balance: number;
  /** Calendar month of `earnedThisMonth` ("YYYY-MM"). */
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

  /**
   * Pays a reward once per key, within the monthly cap (and `dailyCap` for lessons and the daily
   * goal). Returns the Спарки actually paid; with 0 the key stays unpaid and can pay another day.
   */
  earn: (reward: { key: string; kind: TxKind; amount: number; title: string; cap: number; dailyCap?: number }) => number;
  buy: (item: ShopItem) => BuyResult;
  equipAccessory: (accessory: MascotAccessory | null) => void;
  equipFrame: (frame: AvatarFrame | null) => void;
  requestWithdrawal: (amount: number) => Withdrawal | null;
  decideWithdrawal: (id: string, approve: boolean) => void;
  applyReferral: (code: string) => boolean;
}

const tx = (kind: TxKind, amount: number, title: string, ref?: string): SparkTx => ({
  id: createId(),
  kind,
  amount,
  title,
  date: new Date().toISOString(),
  ...(ref ? { ref } : {}),
});

const MAX_HISTORY = 100;

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      balance: 0,
      month: monthKey(),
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

      earn: ({ key, kind, amount, title, cap, dailyCap }) => {
        const state = get();
        if (state.rewarded[key]) return 0;
        const month = monthKey();
        const earned = state.month === month ? state.earnedThisMonth : 0;
        const dayRoom = dailyCap === undefined ? Infinity : dailyCap - earnedToday(state.history);
        const paid = Math.max(0, Math.min(amount, cap - earned, dayRoom));
        if (paid === 0) {
          set({ month, earnedThisMonth: earned });
          return 0;
        }
        set({
          month,
          earnedThisMonth: earned + paid,
          balance: state.balance + paid,
          totalEarned: state.totalEarned + paid,
          rewarded: { ...state.rewarded, [key]: new Date().toISOString() },
          history: [tx(kind, paid, title, key), ...state.history].slice(0, MAX_HISTORY),
        });
        return paid;
      },

      buy: (item) => {
        const state = get();
        if (isCollectible(item) && state.owned.includes(item.id)) return "owned";
        if (state.balance < item.price) return "no-money";

        const next: Partial<WalletState> = {
          balance: state.balance - item.price,
          history: [tx("shop", -item.price, item.title), ...state.history].slice(0, MAX_HISTORY),
        };
        const { effect } = item;
        if (effect.type === "accessory") {
          next.owned = [...state.owned, item.id];
          next.accessory = effect.accessory;
        } else if (effect.type === "frame") {
          next.owned = [...state.owned, item.id];
          next.frame = effect.frame;
        } else if (effect.type === "freeze") {
          useProgressStore.getState().addStreakFreeze();
        } else {
          const order: GiftOrder = {
            id: createId(),
            itemId: item.id,
            title: item.title,
            price: item.price,
            code: `K-${Math.floor(1000 + Math.random() * 9000)}`,
            date: new Date().toISOString(),
          };
          next.orders = [order, ...state.orders];
        }
        set(next);
        return "ok";
      },

      equipAccessory: (accessory) => set({ accessory }),
      equipFrame: (frame) => set({ frame }),

      requestWithdrawal: (amount) => {
        const state = get();
        if (!Number.isInteger(amount) || amount < MIN_WITHDRAWAL || amount > state.balance) return null;
        const request: Withdrawal = {
          id: createId(),
          amount,
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        // The amount is held right away and returned if the parent declines.
        set({
          balance: state.balance - amount,
          withdrawals: [request, ...state.withdrawals],
          history: [tx("withdraw", -amount, "Вывод в тенге"), ...state.history].slice(0, MAX_HISTORY),
        });
        return request;
      },

      decideWithdrawal: (id, approve) => {
        const state = get();
        const request = state.withdrawals.find((w) => w.id === id);
        if (!request || request.status !== "pending") return;
        const withdrawals = state.withdrawals.map((w) =>
          w.id === id ? { ...w, status: approve ? ("approved" as const) : ("declined" as const), decidedAt: new Date().toISOString() } : w,
        );
        set(
          approve
            ? { withdrawals }
            : {
                withdrawals,
                balance: state.balance + request.amount,
                history: [tx("refund", request.amount, "Возврат: вывод отклонён", `refund:${id}`), ...state.history].slice(0, MAX_HISTORY),
              },
        );
      },

      applyReferral: (code) => {
        const state = get();
        if (state.usedReferral) return false;
        set({
          usedReferral: code,
          balance: state.balance + REFERRAL_WELCOME_BONUS,
          totalEarned: state.totalEarned + REFERRAL_WELCOME_BONUS,
          history: [tx("bonus", REFERRAL_WELCOME_BONUS, "Бонус за код друга", "referral"), ...state.history].slice(0, MAX_HISTORY),
        });
        return true;
      },
    }),
    {
      name: persistKey("wallet"),
      storage: createJSONStorage(() => sparkyStorage),
    },
  ),
);

/** Спарки from lessons and the daily goal earned today (counts toward DAILY_SPARK_CAP). */
export function earnedToday(history: SparkTx[]): number {
  const today = dayKey();
  return history
    .filter((t) => t.amount > 0 && t.ref && isDailyCapped(t.ref) && dayKey(new Date(t.date)) === today)
    .reduce((sum, t) => sum + t.amount, 0);
}

/** Спарки earned in the current calendar month (0 once a new month starts). */
export function earnedThisMonth(state: Pick<WalletState, "month" | "earnedThisMonth">): number {
  return state.month === monthKey() ? state.earnedThisMonth : 0;
}
