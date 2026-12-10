import { type Href, router, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { tr } from "@/i18n/ui";
import { useAppAuth, usePersistHydrated } from "@/lib/auth";
import { notificationsSupported, onReminderTap, setupNotifications } from "@/lib/localNotifications";
import { formatReminderTime } from "@/lib/reminderPlan";
import { enableReminders, syncReminders } from "@/lib/reminders";
import { useCourseStore } from "@/store/courseStore";
import { useProgressStore } from "@/store/progressStore";
import { useReminderStore } from "@/store/reminderStore";

import { ConfirmDialog } from "./ConfirmDialog";

// Daily study reminders (docs/notifications.md), rendered once in the root layout inside the
// language gate (a language change remounts it and the texts are rescheduled in the new language).

/** Screens before the app proper: a tapped reminder waits until the student is past them. */
const GATE = new Set(["onboarding", "(auth)", "avatar", "course-select", "demo", "sso-callback", "it-test"]);

function useReminderStoresHydrated(): boolean {
  const reminders = usePersistHydrated(useReminderStore);
  const progress = usePersistHydrated(useProgressStore);
  const course = usePersistHydrated(useCourseStore);
  return reminders && progress && course;
}

export function Reminders() {
  const { mode, isLoaded, isSignedIn } = useAppAuth();
  const hydrated = useReminderStoresHydrated();
  const active = notificationsSupported && isLoaded && isSignedIn && mode !== "guest";
  const segments = useSegments() as string[];
  const [pending, setPending] = useState<string | null>(null);

  // Keep the queue in line with the progress: on start, on return to the app, on every change.
  useEffect(() => {
    if (!notificationsSupported || !hydrated || !isLoaded) return;
    void syncReminders(active);
    if (!active) return;
    const run = () => void syncReminders(true);
    const unsubscribe = [
      useProgressStore.subscribe((s, prev) => {
        if (s.completedLessons !== prev.completedLessons || s.lastActiveDate !== prev.lastActiveDate) run();
      }),
      useCourseStore.subscribe((s, prev) => s.selectedCourse !== prev.selectedCourse && run()),
      useReminderStore.subscribe(run),
    ];
    const app = AppState.addEventListener("change", (state) => state === "active" && run());
    return () => {
      unsubscribe.forEach((u) => u());
      app.remove();
    };
  }, [active, hydrated, isLoaded]);

  // A tapped reminder opens its lesson (also when the tap started the app).
  useEffect(() => {
    if (!notificationsSupported) return;
    setupNotifications();
    return onReminderTap(setPending);
  }, []);

  const inApp = active && segments.length > 0 && !GATE.has(segments[0]);
  useEffect(() => {
    if (!pending || !inApp) return;
    // A microtask, not a synchronous setState in the effect.
    void Promise.resolve().then(() => {
      setPending(null);
      router.push(pending as Href);
    });
  }, [pending, inApp]);

  return <ReminderPrompt active={active && hydrated} onPath={segments[0] === "(tabs)"} />;
}

/** After the first lesson, back on the path: «Напоминать тебе?» — then the system permission. */
function ReminderPrompt({ active, onPath }: { active: boolean; onPath: boolean }) {
  const asked = useReminderStore((s) => s.asked);
  const hour = useReminderStore((s) => s.hour);
  const minute = useReminderStore((s) => s.minute);
  const markAsked = useReminderStore((s) => s.markAsked);
  const lessonsDone = useProgressStore((s) => Object.keys(s.completedLessons).length);
  const due = active && onPath && !asked && lessonsDone >= 1;
  const [shown, setShown] = useState(false);
  const time = formatReminderTime(hour, minute);

  // Let the lesson's celebration finish and the path settle first.
  useEffect(() => {
    if (!due) return;
    const timer = setTimeout(() => setShown(true), 1500);
    return () => clearTimeout(timer);
  }, [due]);

  return (
    <ConfirmDialog
      visible={due && shown}
      title={tr("Напоминать тебе об уроках?")}
      message={tr("Каждый день в {time} Sparky напомнит, где ты остановился. Время можно поменять в профиле.", { time })}
      confirmLabel={tr("Да, напоминай")}
      cancelLabel={tr("Не сейчас")}
      onConfirm={() => {
        setShown(false);
        void enableReminders();
      }}
      onCancel={() => {
        setShown(false);
        markAsked();
      }}
    />
  );
}
