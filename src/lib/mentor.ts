import Constants from "expo-constants";
import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";

import { getUiLang, tr } from "@/i18n/ui";

import { identity } from "./device";

// Client for the AI mentor API route (src/app/api/mentor+api.ts).
// The server streams newline-delimited JSON events with non-ASCII characters
// escaped, so chunks can be decoded byte-by-byte without a TextDecoder.

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface MentorContext {
  courseName?: string;
  lessonTitle?: string;
  studentName?: string;
}

/** The mentor's free questions are used up (HTTP 429, code "limit"): FREE_MENTOR_QUESTIONS in total. */
export class MentorLimitError extends Error {}

type StreamEvent = { type: "text"; text: string } | { type: "error"; message: string } | { type: "done" };

/** Absolute URL of an API route — Expo Go on a phone can't resolve relative URLs. */
export function apiUrl(path: string): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/$/, "") + path;
  if (Platform.OS === "web") return path;
  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.5:8081" in development
  return hostUri ? `http://${hostUri}${path}` : path;
}

const request: typeof expoFetch = Platform.OS === "web" ? (globalThis.fetch as unknown as typeof expoFetch) : expoFetch;

export interface MentorStatus {
  configured: boolean;
  pro?: boolean;
  proUntil?: string | null;
  /** Сколько бесплатных вопросов осталось всего (null — полный доступ, без ограничений). */
  left?: number | null;
  limit?: number;
}

/** Заголовки для наставника: токен Clerk и id устройства (для бесплатного лимита). */
function authHeaders(token: string | null): Record<string, string> {
  return { ...(token ? { Authorization: `Bearer ${token}` } : {}), "x-family-id": identity().id };
}

export async function fetchMentorStatus(token: string | null = null): Promise<MentorStatus | null> {
  try {
    const res = await request(apiUrl("/api/mentor"), { headers: authHeaders(token) });
    if (!res.ok) return null;
    return (await res.json()) as MentorStatus;
  } catch {
    return null;
  }
}

function decodeAscii(bytes: Uint8Array): string {
  let out = "";
  const CHUNK = 8192;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return out;
}

export async function streamMentorReply({
  messages,
  context,
  token,
  signal,
  onText,
}: {
  messages: ChatTurn[];
  context: MentorContext;
  token: string | null;
  signal?: AbortSignal;
  onText: (text: string) => void;
}): Promise<void> {
  let res: Awaited<ReturnType<typeof expoFetch>>;
  try {
    res = await request(apiUrl("/api/mentor"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(token),
      },
      body: JSON.stringify({ messages, context, lang: getUiLang() }),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) return;
    throw new Error(tr("Нет связи с сервером наставника. Проверь интернет и что запущен `npx expo start`."), { cause: err });
  }

  if (!res.ok) {
    let message = tr("Ошибка сервера ({status})", { status: res.status });
    let code: string | undefined;
    try {
      const body = (await res.json()) as { error?: string; code?: string };
      if (body.error) message = body.error;
      code = body.code;
    } catch {}
    // Server messages are Russian; the ones a student meets often are shown in the app's language.
    if (code === "limit") throw new MentorLimitError(tr("Бесплатные вопросы закончились. С полным доступом Sparky отвечает без ограничений →"));
    if (res.status === 401) throw new Error(tr("Войди в аккаунт, чтобы общаться с наставником."));
    if (res.status === 503) throw new Error(tr("Sparky пока учится отвечать на вопросы и скоро будет онлайн. Загляни чуть позже!"));
    throw new Error(message);
  }

  let buffer = "";
  const handleLine = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line) as StreamEvent;
    if (event.type === "text") onText(event.text);
    if (event.type === "error") throw new Error(event.message);
  };

  const reader = res.body?.getReader();
  if (!reader) {
    (await res.text()).split("\n").forEach(handleLine);
    return;
  }

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decodeAscii(value);
    let newline: number;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      handleLine(buffer.slice(0, newline));
      buffer = buffer.slice(newline + 1);
    }
  }
  handleLine(buffer);
}

/** Prompt for "explain my mistake", sent from a lesson's feedback panel. */
/**
 * Sparky's short answer about a lesson mistake, from the lesson itself — shown when the free
 * questions are used up, so the student still learns why (no AI call, no limit).
 */
export function buildMistakeFallback({ correct, explanation }: { correct: string; explanation: string }): string {
  return [
    tr("Коротко: правильный ответ — {correct}.", { correct }),
    explanation,
    tr("Подробно разберу завтра, когда появятся новые вопросы, — или сразу с полным доступом."),
  ].join("\n\n");
}

export function buildMistakePrompt({
  lessonTitle,
  question,
  code,
  lang,
  answer,
  correct,
}: {
  lessonTitle: string;
  question: string;
  code?: string;
  lang: string;
  answer: string;
  correct: string;
}): string {
  const parts = [
    tr("Я прохожу урок «{lesson}» и ошибся в задании.", { lesson: lessonTitle }),
    tr("Задание: {question}", { question }),
  ];
  if (code) parts.push(`${tr("Код:")}\n\`\`\`${lang}\n${code}\n\`\`\``);
  parts.push(tr("Мой ответ: {answer}", { answer }), tr("Правильный ответ: {correct}", { correct }));
  parts.push(tr("Объясни простыми словами, почему правильный ответ именно такой."));
  return parts.join("\n\n");
}
