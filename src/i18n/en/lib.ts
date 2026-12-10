// lib interface strings: Russian text → translation. See src/i18n/ui.ts.
const strings: Record<string, string> = {
  // Спарки
  "Спарк|Спарка|Спарков": "Spark|Sparks",
  "Цель дня выполнена": "Daily goal done",
  // Accounts (src/lib/auth.tsx, clerkErrors.ts, useSocialAuth.ts)
  "Гость": "Guest",
  "друг": "friend",
  "Этот email уже зарегистрирован. Попробуй войти.": "This email is already registered. Try signing in.",
  "Аккаунт с таким email не найден. Зарегистрируйся!": "No account with this email. Sign up!",
  "Неверный пароль. Попробуй ещё раз.": "Wrong password. Try again.",
  "Этот пароль встречался в утечках. Придумай другой.": "This password has shown up in data leaks. Pick another one.",
  "Пароль слишком короткий — нужно минимум 8 символов.": "The password is too short — it needs at least 8 characters.",
  "Пароль слишком простой. Добавь цифры и буквы.": "The password is too simple. Add numbers and letters.",
  "Проверь, правильно ли введён email.": "Check that the email is typed correctly.",
  "Неверный код. Проверь письмо и попробуй снова.": "Wrong code. Check the email and try again.",
  "Код устарел. Отправь новый.": "The code has expired. Send a new one.",
  "Слишком много попыток. Подожди немного.": "Too many attempts. Wait a little.",
  "Ты уже вошёл в аккаунт.": "You're already signed in.",
  "Не получилось войти через соцсеть. Попробуй ещё раз.": "Couldn't sign in with the social account. Try again.",
  // Parents and requests (family.ts, leads.ts)
  "Не получилось получить код. Попробуй ещё раз.": "Couldn't get the code. Try again.",
  "Не получилось отправить запрос родителю.": "Couldn't send the request to your parent.",
  "Не получилось отправить.": "Couldn't send it.",
  "Не удалось отправить заявку.": "Couldn't send the request.",
  "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.":
    "No connection to the server. Check your internet and try again.",
  "Код не подошёл.": "The code didn't work.",
  "Утро": "Morning",
  "День": "Afternoon",
  "Вечер": "Evening",
  "Любое время": "Any time",
  // Mentor client (mentor.ts)
  "Нет связи с сервером наставника. Проверь интернет и что запущен `npx expo start`.":
    "No connection to the mentor server. Check your internet and that `npx expo start` is running.",
  "Ошибка сервера ({status})": "Server error ({status})",
  "Войди в аккаунт, чтобы общаться с наставником.": "Sign in to chat with the mentor.",
  "Sparky пока учится отвечать на вопросы и скоро будет онлайн. Загляни чуть позже!":
    "Sparky is still learning to answer questions and will be online soon. Come back a bit later!",
  "Попытки на сегодня закончились — завтра будут новые. В Pro без ограничений.":
    "You're out of questions for today — new ones come tomorrow. Pro has no limit.",
  "Я прохожу урок «{lesson}» и ошибся в задании.": "I'm doing the lesson “{lesson}” and made a mistake in a task.",
  "Задание: {question}": "Task: {question}",
  "Код:": "Code:",
  "Мой ответ: {answer}": "My answer: {answer}",
  "Правильный ответ: {correct}": "Correct answer: {correct}",
  "Объясни простыми словами, почему правильный ответ именно такой.":
    "Explain in simple words why the correct answer is this one.",
  // Video lesson (narration.ts)
  "Привет! Сегодня урок «{title}».": "Hi! Today's lesson is “{title}”.",
  "Совет: {text}": "Tip: {text}",
  "Практика": "Practice",
  "Теперь закрепим знания на практике.": "Now let's practice what we learned.",
  "Жми «Начать урок» — и вперёд за Спарками!": "Tap “Start lesson” — and go earn Sparks!",
  // Legal pages frame (LegalPage.tsx)
  "Обновлено {date}": "Updated {date}",
  "Вопросы и запросы на удаление данных: {email}": "Questions and data deletion requests: {email}",
  // Edits from the team chat (sounds, «Проверь себя», flashcards, mentor after the limit)
  "Коротко: правильный ответ — {correct}.": "In short: the right answer is {correct}.",
  "Подробно разберу завтра, когда появятся новые вопросы, — или сразу с полным доступом.": "I’ll explain it in detail tomorrow when new questions appear — or right away with full access.",
};

export default strings;
