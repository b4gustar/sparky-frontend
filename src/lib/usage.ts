import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import { AppState, Platform } from "react-native";

import { dayKey } from "./date";
import { apiUrl } from "./mentor";

// Installs and time in the app for «Аналитика» in the admin panel (docs/analytics.md). This device
// gets a random install id (kept only here — not the account, not the family, not synced), and the
// seconds the app was on screen today go to POST /api/usage every 2 minutes, on start and when the
// app goes to the background. Nothing about the child or lessons: those come from the account.

const KEY = "sparky-usage";
const FLUSH_MS = 2 * 60 * 1000;
/** At most this much counts between two ticks: a phone asleep without an AppState change adds nothing. */
const MAX_STEP_MS = FLUSH_MS + 30_000;

type Saved = { id: string; day: string; seconds: number };
type TokenFn = () => Promise<string | null>;

let saved: Saved | null = null;
/** When the app came to the foreground (null while in the background). */
let since: number | null = null;
let lastSent: { day: string; seconds: number } | null = null;
let getToken: TokenFn = async () => null;

/** The account's token (when the student is signed in) links the install to the account. */
export function setUsageToken(fn: TokenFn) {
  getToken = fn;
}

async function load(): Promise<Saved> {
  if (saved) return saved;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as Partial<Saved>) : null;
    if (s && typeof s.id === "string" && typeof s.day === "string" && typeof s.seconds === "number") saved = s as Saved;
  } catch {}
  if (!saved) saved = { id: Crypto.randomUUID(), day: dayKey(), seconds: 0 };
  return saved;
}

async function send(s: Saved) {
  if (lastSent && lastSent.day === s.day && lastSent.seconds === s.seconds) return;
  const body = { install: s.id, day: s.day, seconds: Math.min(86_400, s.seconds), platform: Platform.OS, version: Constants.expoConfig?.version ?? null };
  const token = await getToken().catch(() => null);
  try {
    const res = await fetch(apiUrl("/api/usage"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      keepalive: true,
    });
    if (res.ok) lastSent = { day: s.day, seconds: s.seconds };
  } catch {}
}

/** Adds the time on screen since the last tick and sends it; a new day starts from zero after the old one is sent. */
async function tick(stillActive: boolean) {
  const s = await load();
  const now = Date.now();
  if (since !== null) s.seconds += Math.round(Math.min(now - since, MAX_STEP_MS) / 1000);
  since = stillActive ? now : null;
  const today = dayKey();
  if (s.day !== today) {
    await send(s);
    s.day = today;
    s.seconds = 0;
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  await send(s);
}

/** Starts counting; returns the stop function. The first send records the install right away. */
export function startUsage(): () => void {
  since = AppState.currentState === "active" ? Date.now() : null;
  void tick(since !== null);
  const sub = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      if (since === null) since = Date.now();
    } else if (since !== null) {
      void tick(false);
    }
  });
  const timer = setInterval(() => {
    if (since !== null) void tick(true);
  }, FLUSH_MS);
  return () => {
    sub.remove();
    clearInterval(timer);
  };
}
