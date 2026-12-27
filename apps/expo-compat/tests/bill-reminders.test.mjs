import assert from "node:assert/strict";
import test from "node:test";
import { billReminders, MAX_REMINDERS } from "../src/bill-reminders.ts";

const bill = (id, date, extra = {}) => ({ id, title: id, amount: 1000, date, recurring: false, reminder: true, paid: false, ...extra });
const now = new Date(2026, 10, 24, 12, 0); // 24 Nov 2026, 12:00 local

test("reminds at 09:00 the day before, or on the due day when the day before has passed", () => {
  const out = billReminders([bill("later", "2026-11-28"), bill("tomorrow", "2026-11-25"), bill("today", "2026-11-24")], now);
  // tomorrow: the day-before slot (24th 09:00) has passed, so 09:00 on the due day; today: both slots passed.
  assert.deepEqual(out.map((r) => [r.billId, r.at.getDate(), r.at.getHours()]), [["tomorrow", 25, 9], ["later", 27, 9]]);
  const morning = new Date(2026, 10, 24, 8, 0);
  // Before 09:00 both land at 09:00 today (a tie, so compare without order).
  assert.deepEqual(billReminders([bill("tomorrow", "2026-11-25"), bill("today", "2026-11-24")], morning).map((r) => `${r.billId}@${r.at.getDate()}`).sort(),
    ["today@24", "tomorrow@24"]);
});

test("paid bills, reminders off, past dates and non-ISO dates get none; soonest first, capped", () => {
  const none = [bill("paid", "2026-12-01", { paid: true }), bill("off", "2026-12-01", { reminder: false }), bill("past", "2026-11-01"), bill("label", "Dec 02")];
  assert.deepEqual(billReminders(none, now), []);
  const many = Array.from({ length: 30 }, (_, i) => bill(`b${i}`, `2026-12-${String(30 - i).padStart(2, "0")}`.replace("-12-00", "-12-01")));
  const out = billReminders(many, now);
  assert.equal(out.length, MAX_REMINDERS);
  assert.ok(out.every((r, i) => i === 0 || r.at >= out[i - 1].at));
});
