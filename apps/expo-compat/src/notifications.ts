import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { BillReminder } from "./bill-reminders";

/** Local payment reminders on the phone. Nothing is sent from a server. */
export const remindersSupported = true;
export type PermissionResult = "granted" | "denied" | "blocked";
const CHANNEL = "payment-reminders";
const TAG = "zippp-bill";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Ask once; if the person said no for good, say so instead of asking again. */
export async function requestReminderPermission(channelName: string): Promise<PermissionResult> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: channelName, importance: Notifications.AndroidImportance.DEFAULT });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return "granted";
  if (!current.canAskAgain) return "blocked";
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted ? "granted" : asked.canAskAgain ? "denied" : "blocked";
}

/** Replace ZIPPP's scheduled reminders with this list. Other apps' notifications are untouched. */
export async function syncReminders(reminders: BillReminder[], content: (billId: string) => { title: string; body: string }): Promise<void> {
  await cancelReminders();
  for (const reminder of reminders) {
    const { title, body } = content(reminder.billId);
    await Notifications.scheduleNotificationAsync({
      identifier: `${TAG}-${reminder.billId}`,
      content: { title, body, data: { tag: TAG, billId: reminder.billId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.at, channelId: CHANNEL },
    });
  }
}

export async function cancelReminders(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter((n) => n.identifier.startsWith(TAG)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}
