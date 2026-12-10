import * as Notifications from "expo-notifications";
import { Linking, Platform } from "react-native";

import type { ReminderItem, ReminderPermission } from "./localNotifications";

// expo-notifications on Android and iOS: local notifications only (no push token, no server).
// The web build gets the no-op twin, localNotifications.ts.

export const notificationsSupported = true;

/** Android channel of the study reminders (its name is shown in the system settings). */
const CHANNEL = "reminders";

let handlerSet = false;

/** In the foreground a reminder is pointless (the student is already here): keep it in the list only. */
export function setupNotifications(): void {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Android 13+ shows the permission prompt only when a channel exists, so create it first. */
export async function ensureChannel(name: string): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

function toPermission(p: Notifications.NotificationPermissionsStatus): ReminderPermission {
  const ios = p.ios?.status;
  const granted =
    p.granted ||
    ios === Notifications.IosAuthorizationStatus.AUTHORIZED ||
    ios === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    ios === Notifications.IosAuthorizationStatus.EPHEMERAL;
  return { granted, canAskAgain: p.canAskAgain };
}

export async function getPermission(): Promise<ReminderPermission> {
  return toPermission(await Notifications.getPermissionsAsync());
}

export async function requestPermission(channelName: string): Promise<ReminderPermission> {
  await ensureChannel(channelName);
  const current = await getPermission();
  if (current.granted || !current.canAskAgain) return current;
  return toPermission(
    await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }),
  );
}

/** Replaces every queued reminder with `items` (the app schedules nothing else). */
export async function replaceReminders(items: ReminderItem[], channelName: string): Promise<void> {
  await ensureChannel(channelName);
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const [i, item] of items.entries()) {
    await Notifications.scheduleNotificationAsync({
      identifier: `reminder-${i}`,
      content: { title: item.title, body: item.body, data: { url: item.url }, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.date, channelId: CHANNEL },
    });
  }
}

export async function cancelReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Calls `onOpen(url)` when the student taps a reminder — while the app runs, and once for the tap
 * that cold-started it. Returns the unsubscribe function.
 */
export function onReminderTap(onOpen: (url: string) => void): () => void {
  const seen = new Set<string>();
  const handle = (response: Notifications.NotificationResponse | null) => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { request, date } = response.notification;
    const key = `${request.identifier}:${date}`;
    if (seen.has(key)) return;
    seen.add(key);
    const url = request.content.data?.url;
    if (typeof url === "string" && url.startsWith("/")) onOpen(url);
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  void Notifications.getLastNotificationResponseAsync()
    .then((response) => {
      handle(response);
      return Notifications.clearLastNotificationResponseAsync();
    })
    .catch(() => {});
  return () => subscription.remove();
}

export function openSystemSettings(): void {
  void Linking.openSettings();
}
