import { tr } from "@/i18n/ui";

// Friendly messages for common Clerk error codes (Russian keys, translated with tr() when shown).

const MESSAGES: Record<string, string> = {
  form_identifier_exists: "Этот email уже зарегистрирован. Попробуй войти.",
  form_identifier_not_found: "Аккаунт с таким email не найден. Зарегистрируйся!",
  form_password_incorrect: "Неверный пароль. Попробуй ещё раз.",
  form_password_pwned: "Этот пароль встречался в утечках. Придумай другой.",
  form_password_length_too_short: "Пароль слишком короткий — нужно минимум 8 символов.",
  form_password_not_strong_enough: "Пароль слишком простой. Добавь цифры и буквы.",
  form_param_format_invalid: "Проверь, правильно ли введён email.",
  form_code_incorrect: "Неверный код. Проверь письмо и попробуй снова.",
  verification_expired: "Код устарел. Отправь новый.",
  too_many_requests: "Слишком много попыток. Подожди немного.",
  session_exists: "Ты уже вошёл в аккаунт.",
};

interface ClerkLikeError {
  code?: string;
  message?: string;
  longMessage?: string;
  errors?: { code?: string; message?: string; longMessage?: string }[];
}

export function clerkErrorMessage(error: unknown, fallback: string): string {
  const e = (error ?? {}) as ClerkLikeError;
  const code = e.errors?.[0]?.code ?? e.code;
  if (code && MESSAGES[code]) return tr(MESSAGES[code]);
  const detail = e.errors?.[0]?.longMessage ?? e.longMessage ?? e.errors?.[0]?.message ?? e.message;
  return detail ? `${fallback} (${detail})` : fallback;
}
