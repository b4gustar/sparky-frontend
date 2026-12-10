// notify interface strings (study reminders): Russian text → translation. See src/i18n/ui.ts.
const strings: Record<string, string> = {
  // src/lib/reminders.ts — the notification and the Android channel
  "Напоминания об уроках": "Lesson reminders",
  "Продолжим урок «{title}»? Sparky ждёт 🐾": "Shall we continue “{title}”? Sparky is waiting 🐾",
  "Sparky скучает 🐾 Загляни на пару минут — повторим пройденное?": "Sparky misses you 🐾 Drop by for a couple of minutes to review what you've learned?",

  // src/components/Reminders.tsx — the question after the first lesson
  "Напоминать тебе об уроках?": "Want lesson reminders?",
  "Каждый день в {time} Sparky напомнит, где ты остановился. Время можно поменять в профиле.":
    "Every day at {time} Sparky will remind you where you stopped. You can change the time in your profile.",
  "Да, напоминай": "Yes, remind me",
  "Не сейчас": "Not now",

  // src/components/ReminderSetting.tsx — Profile
  "Напоминания": "Reminders",
  "Каждый день в {time}": "Every day at {time}",
  "Напоминать каждый день": "Remind me every day",
  "Время: {time}": "Time: {time}",
  "На 30 минут раньше": "30 minutes earlier",
  "На 30 минут позже": "30 minutes later",
  "Если сегодня ты уже позанимался, Sparky напомнит только завтра.": "If you've already studied today, Sparky will remind you tomorrow.",
  "Уведомления для Sparky выключены в настройках телефона.": "Notifications for Sparky are turned off in your phone settings.",
  "Открыть настройки": "Open settings",
};

export default strings;
