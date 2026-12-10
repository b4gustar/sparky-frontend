// Pure scheduling math for the daily study reminder (no imports, so it can be unit-run in Node).
// See docs/notifications.md.

/** How many days ahead one-shot reminders are queued: after two weeks away Sparky stops asking. */
export const REMINDER_DAYS = 14;

export const DEFAULT_REMINDER_TIME = { hour: 18, minute: 0 };

/** The time picker in Profile: 07:00 … 21:30 in steps of 30 minutes. */
export const REMINDER_STEP_MIN = 30;
const EARLIEST_MIN = 7 * 60;
const LATEST_MIN = 21 * 60 + 30;

/**
 * When the next reminders go off: every day at `hour:minute` local time, starting today — or
 * tomorrow when the student already studied today or today's time has (almost) passed.
 * One-shot dates instead of a repeating daily trigger, so today's reminder can be skipped.
 */
export function planReminderDates({
  now,
  hour,
  minute,
  studiedToday,
  days = REMINDER_DAYS,
}: {
  now: Date;
  hour: number;
  minute: number;
  studiedToday: boolean;
  days?: number;
}): Date[] {
  const dates: Date[] = [];
  for (let i = studiedToday ? 1 : 0; dates.length < days; i++) {
    // The Date constructor rolls over month and year ends by itself.
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute, 0, 0);
    // A reminder due within the next minute would arrive while the student is in the app.
    if (at.getTime() <= now.getTime() + 60_000) continue;
    dates.push(at);
  }
  return dates;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

export function formatReminderTime(hour: number, minute: number): string {
  return `${pad2(hour)}:${pad2(minute)}`;
}

/** The time `steps` × 30 minutes later (or earlier), kept within 07:00 … 21:30. */
export function shiftReminderTime(hour: number, minute: number, steps: number): { hour: number; minute: number } {
  const total = Math.min(LATEST_MIN, Math.max(EARLIEST_MIN, hour * 60 + minute + steps * REMINDER_STEP_MIN));
  return { hour: Math.floor(total / 60), minute: total % 60 };
}

export const canShiftReminder = (hour: number, minute: number, steps: number) => {
  const total = hour * 60 + minute + steps * REMINDER_STEP_MIN;
  return total >= EARLIEST_MIN && total <= LATEST_MIN;
};
