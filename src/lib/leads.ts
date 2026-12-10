import { Platform } from "react-native";

import { tr } from "@/i18n/ui";
import type { AccountGrant } from "@/store/familyStore";
import { PlanId } from "@/types/learning";

import { identity } from "./device";
import { apiUrl } from "./mentor";

// Client of the lead form and access codes (src/app/api/lead+api.ts, access+api.ts).
// There are no payments in the app: parents leave a request and a manager grants access.

export type PaidPlanId = Exclude<PlanId, "start">;

export const CALL_TIMES = ["Утро", "День", "Вечер", "Любое время"] as const;
export type CallTime = (typeof CALL_TIMES)[number];

export interface LeadInput {
  parentName: string;
  phone: string;
  childName: string;
  plan: PaidPlanId;
  months: 6 | 12;
  callTime: CallTime | null;
  comment: string;
  /** Whether the parent saw prices before sending the request. */
  seenPrice: boolean;
}

/** The 10 digits after +7 — from typed text ("+7 (701…") or a pasted number ("8 701 …"). */
export function nationalDigits(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (input.trim().startsWith("+7")) return digits.slice(1, 11);
  if (digits.length === 11 && /^[78]/.test(digits)) return digits.slice(1);
  return digits.slice(0, 10);
}

/** "+7 (701) 123-45-67", built as the parent types. */
export function formatPhone(national: string): string {
  const d = national.slice(0, 10);
  let out = "+7";
  if (d.length > 0) out += ` (${d.slice(0, 3)}`;
  if (d.length >= 3) out += ")";
  if (d.length > 3) out += ` ${d.slice(3, 6)}`;
  if (d.length > 6) out += `-${d.slice(6, 8)}`;
  if (d.length > 8) out += `-${d.slice(8, 10)}`;
  return out;
}

export function isPhoneComplete(input: string): boolean {
  return nationalDigits(input).length === 10;
}

async function postJson(path: string, body: unknown, headers: Record<string, string> = {}): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(apiUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, data };
}

export async function sendLead(lead: LeadInput): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { ok, data } = await postJson("/api/lead", { ...lead, platform: Platform.OS });
    if (ok) return { ok: true };
    return { ok: false, error: typeof data.error === "string" ? data.error : tr("Не удалось отправить заявку.") };
  } catch {
    return { ok: false, error: tr("Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.") };
  }
}

/**
 * Activates a manager's code. The server takes it once: for the signed-in account (Clerk token) or,
 * in demo mode, for this device. `grant` — the account's access after it (null without Clerk).
 */
export async function redeemAccessCode(
  code: string,
  token: string | null,
): Promise<{ plan: PaidPlanId; months: number; grant: AccountGrant | null; again: boolean } | { error: string }> {
  try {
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : { "x-family-id": identity().id };
    const { ok, data } = await postJson("/api/access", { code }, headers);
    if (ok && typeof data.plan === "string" && typeof data.months === "number") {
      const g = data.grant as Partial<AccountGrant> | null | undefined;
      const grant = g && typeof g.plan === "string" && typeof g.until === "string" ? ({ plan: g.plan, until: g.until } as AccountGrant) : null;
      return { plan: data.plan as PaidPlanId, months: data.months, grant, again: data.again === true };
    }
    return { error: typeof data.error === "string" ? data.error : tr("Код не подошёл.") };
  } catch {
    return { error: tr("Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.") };
  }
}
