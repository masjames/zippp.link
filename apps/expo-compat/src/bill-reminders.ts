import type { DemoBill } from "./demo-api";

/** One local reminder for an unpaid bill with its reminder switched on. */
export type BillReminder = { billId: string; at: Date };
export const REMINDER_HOUR = 9;
export const MAX_REMINDERS = 20;

/**
 * When to remind: 09:00 local the day before the due date, or 09:00 on the due date if the day before
 * has passed. Never in the past. Bills without an ISO date (YYYY-MM-DD), paid bills and bills with the
 * reminder off get none. The soonest MAX_REMINDERS are kept.
 */
export function billReminders(bills: DemoBill[], now = new Date()): BillReminder[] {
  const out: BillReminder[] = [];
  for (const bill of bills) {
    if (bill.paid || !bill.reminder) continue;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(bill.date);
    if (!match) continue;
    const [y, m, d] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
    const dayBefore = new Date(y, m, d - 1, REMINDER_HOUR);
    const dueDay = new Date(y, m, d, REMINDER_HOUR);
    const at = dayBefore > now ? dayBefore : dueDay > now ? dueDay : null;
    if (at) out.push({ billId: bill.id, at });
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_REMINDERS);
}
