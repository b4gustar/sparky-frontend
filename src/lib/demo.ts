import { apiUrl } from "./mentor";

// Демо-доступ по ссылке sparky.plus/demo/<token> (выдаёт куратор или отдел продаж в админке).
// Сервер — src/app/api/demo+api.ts: время демо идёт с первого открытия.

export type DemoError = "not_found" | "revoked" | "expired" | "stale" | "off" | "network";

/** The promo («Акция») in the demo lasts 5 hours from the parent's FIRST open of the link. */
export const PROMO_HOURS = 5;

/**
 * endsAt — end of the demo; promoEndsAt — end of the 5-hour promo (first open + 5 h; null when the
 * server didn't say when the link was opened). Both are on this device's clock.
 */
export type DemoAccess = { ok: true; endsAt: number; promoEndsAt: number | null; minutes: number } | { ok: false; error: DemoError };

interface DemoAnswer {
  expiresAt?: string | null;
  openedAt?: string | null;
  now?: string;
  minutes?: number;
  error?: DemoError;
}

/** Turns the server answer into an end time on this device's clock (its clock may be off). */
function toAccess(data: DemoAnswer, sentAt: number): DemoAccess {
  if (data.error || !data.expiresAt || !data.now) return { ok: false, error: data.error ?? "off" };
  // Offset between the clocks: the middle of the request on ours minus the server's "now".
  const raw = (sentAt + Date.now()) / 2 - new Date(data.now).getTime();
  const offset = Number.isFinite(raw) ? raw : 0;
  const opened = data.openedAt ? new Date(data.openedAt).getTime() : NaN;
  return {
    ok: true,
    endsAt: new Date(data.expiresAt).getTime() + offset,
    promoEndsAt: Number.isFinite(opened) ? opened + PROMO_HOURS * 3_600_000 + offset : null,
    minutes: data.minutes ?? 15,
  };
}

async function call(path: string, init?: RequestInit): Promise<DemoAccess> {
  const sentAt = Date.now();
  try {
    const res = await fetch(apiUrl(path), init);
    return toAccess((await res.json().catch(() => ({}))) as DemoAnswer, sentAt);
  } catch {
    return { ok: false, error: "network" };
  }
}

/** Opens the demo: the first open starts its timer. */
export const openDemo = (token: string) =>
  call("/api/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });

/** Checks the demo without opening it again (a revoked link stops the demo). */
export const checkDemo = (token: string) => call(`/api/demo?token=${encodeURIComponent(token)}`);

/** Analytics of a demo link (table demo_events, shown in the admin «Демо-доступ»). */
export type DemoEvent =
  | "video_25"
  | "video_50"
  | "video_75"
  | "video_100"
  | "video_skip"
  | "finale"
  | "cta"
  | `tour_step:${string}`;

const sent = new Set<string>();

/** Sends an event once per page load (the server keeps only the first of each kind anyway). Never throws. */
export function trackDemo(token: string, event: DemoEvent, meta?: Record<string, string | number | boolean>): void {
  const key = `${token}|${event}`;
  if (!token || sent.has(key)) return;
  sent.add(key);
  fetch(apiUrl("/api/demo"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, event, meta }),
    keepalive: true,
  }).catch(() => {});
}

export const DEMO_ERRORS: Record<DemoError, { title: string; text: string }> = {
  not_found: { title: "Ссылка не найдена", text: "Проверьте ссылку или попросите менеджера прислать новую." },
  revoked: { title: "Демо-доступ отозван", text: "Попросите менеджера, который прислал ссылку, выдать новую." },
  expired: { title: "Демо-время закончилось", text: "Понравилось? Напишите менеджеру, который прислал ссылку, — он поможет начать учиться." },
  stale: { title: "Ссылка устарела", text: "Её не открыли в течение суток. Попросите менеджера прислать новую." },
  off: { title: "Демо сейчас недоступно", text: "Попробуйте открыть ссылку чуть позже." },
  network: { title: "Нет связи", text: "Проверьте интернет и откройте ссылку ещё раз." },
};

/** "04:59:59" — hours, minutes and seconds left, each two digits (the promo timer). */
export function clockParts(ms: number): [string, string, string] {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return [pad(Math.floor(total / 3600)), pad(Math.floor((total % 3600) / 60)), pad(total % 60)];
}

/** "14:05" — minutes and seconds left. */
export function formatLeft(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}
