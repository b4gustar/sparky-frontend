// Web (and SSR) twin of localNotifications.native.ts: the site has no study reminders, so the
// Profile hides the setting and nothing is scheduled. Keep the exports in sync with the native file.

export interface ReminderItem {
  date: Date;
  title: string;
  body: string;
  /** Route the tap opens, e.g. /lesson/py-1-1. */
  url: string;
}

export interface ReminderPermission {
  granted: boolean;
  /** False once the student said «no» for good — only the system settings can turn it on then. */
  canAskAgain: boolean;
}

export const notificationsSupported: boolean = false;

export function setupNotifications(): void {}

export async function ensureChannel(_name: string): Promise<void> {}

export async function getPermission(): Promise<ReminderPermission> {
  return { granted: false, canAskAgain: false };
}

export async function requestPermission(_channelName: string): Promise<ReminderPermission> {
  return { granted: false, canAskAgain: false };
}

export async function replaceReminders(_items: ReminderItem[], _channelName: string): Promise<void> {}

export async function cancelReminders(): Promise<void> {}

export function onReminderTap(_onOpen: (url: string) => void): () => void {
  return () => {};
}

export function openSystemSettings(): void {}
