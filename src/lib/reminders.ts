import { getNextLesson } from "@/data";
import { getUiLang, tr } from "@/i18n/ui";
import { useCourseStore } from "@/store/courseStore";
import { useProgressStore } from "@/store/progressStore";
import { useReminderStore } from "@/store/reminderStore";

import { dayKey } from "./date";
import {
  cancelReminders,
  getPermission,
  notificationsSupported,
  type ReminderItem,
  replaceReminders,
  requestPermission,
} from "./localNotifications";
import { planReminderDates } from "./reminderPlan";

// Daily study reminders (docs/notifications.md): local notifications for the next 14 days at the
// time the student picked, naming the lesson where they stopped. Rescheduled on app start, on return
// to the foreground and whenever the next lesson, today's activity or the settings change
// (src/components/Reminders.tsx). A day the student already studied gets no reminder.

export const channelName = () => tr("Напоминания об уроках");

/** What the queued reminders were built from; equal → nothing to do. */
let lastKey = "";
let queue: Promise<void> = Promise.resolve();

/** The reminder text for the current state (in the interface language). */
export function reminderContent(): Omit<ReminderItem, "date"> {
  const courseId = useCourseStore.getState().selectedCourse;
  const lesson = courseId ? getNextLesson(courseId, useProgressStore.getState().completedLessons) : undefined;
  if (lesson) {
    return {
      title: "Sparky",
      body: tr("Продолжим урок «{title}»? Sparky ждёт 🐾", { title: lesson.title }),
      url: `/lesson/${lesson.id}`,
    };
  }
  return {
    title: "Sparky",
    body: tr("Sparky скучает 🐾 Загляни на пару минут — повторим пройденное?"),
    url: "/(tabs)",
  };
}

async function sync(active: boolean): Promise<void> {
  const settings = useReminderStore.getState();
  if (!active || !settings.enabled || !(await getPermission()).granted) {
    if (lastKey !== "off") await cancelReminders();
    lastKey = "off";
    return;
  }
  const progress = useProgressStore.getState();
  const today = dayKey();
  const studiedToday = progress.lastActiveDate === today;
  const content = reminderContent();
  const key = [settings.hour, settings.minute, content.url, content.body, studiedToday, today, getUiLang()].join("|");
  if (key === lastKey) return;
  const dates = planReminderDates({ now: new Date(), hour: settings.hour, minute: settings.minute, studiedToday });
  await replaceReminders(
    dates.map((date) => ({ ...content, date })),
    channelName(),
  );
  lastKey = key;
}

/**
 * Brings the queued reminders in line with the current state. `active` — a signed-in student
 * (not a demo guest); otherwise everything is cancelled. Calls run one after another.
 */
export function syncReminders(active: boolean): Promise<void> {
  if (!notificationsSupported) return Promise.resolve();
  queue = queue
    .then(() => sync(active))
    .catch((error) => {
      lastKey = "";
      console.warn("[reminders]", error);
    });
  return queue;
}

/** Asks the system for permission and turns reminders on if allowed. Returns whether they are on. */
export async function enableReminders(): Promise<{ on: boolean; canAskAgain: boolean }> {
  const permission = await requestPermission(channelName()).catch(() => ({ granted: false, canAskAgain: false }));
  useReminderStore.getState().setEnabled(permission.granted);
  return { on: permission.granted, canAskAgain: permission.canAskAgain };
}
