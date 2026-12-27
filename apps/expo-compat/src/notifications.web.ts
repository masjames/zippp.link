import type { BillReminder } from "./bill-reminders";

/** The web app does not send reminders; the phone app does. */
export const remindersSupported = false;
export type PermissionResult = "granted" | "denied" | "blocked";
export async function requestReminderPermission(_channelName: string): Promise<PermissionResult> { return "denied"; }
export async function syncReminders(_reminders: BillReminder[], _content: (billId: string) => { title: string; body: string }): Promise<void> {}
export async function cancelReminders(): Promise<void> {}
