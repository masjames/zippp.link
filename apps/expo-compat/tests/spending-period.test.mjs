import assert from "node:assert/strict";
import test from "node:test";
import { getPeriodRange, normalizeDateOnly, queryExpensePeriod } from "../src/spending-period.ts";

// This test file runs in its own Node test process. Force a real DST zone so
// the date-only contract is exercised across 23-hour and 25-hour local days.
process.env.TZ = "America/New_York";

const localDate = (year, month, day, hour = 12) => {
  const value = new Date(2000, 0, 1, hour);
  value.setFullYear(year, month - 1, day);
  return value;
};
const transaction = (id, kind, date, amount = 100) => ({
  id, title: id, category: "Food", amount, kind, date, accountId: "daily",
});

test("normalizes only valid date-only values and anchors legacy day words to the injected local clock", () => {
  const now = localDate(2024, 3, 1);
  assert.equal(normalizeDateOnly(" 2024-02-29 ", now), "2024-02-29");
  assert.equal(normalizeDateOnly("Today", now), "2024-03-01");
  assert.equal(normalizeDateOnly("Yesterday", now), "2024-02-29");
  assert.equal(normalizeDateOnly("2023-02-29", now), null);
  assert.equal(normalizeDateOnly("2024-04-31", now), null);
  assert.equal(normalizeDateOnly("2024-2-09", now), null);
  assert.equal(normalizeDateOnly("2024-03-01T00:00:00Z", now), null);
  assert.equal(normalizeDateOnly("0000-01-01", now), null);
  assert.equal(normalizeDateOnly("10000-01-01", now), null);
  assert.equal(normalizeDateOnly(20240301, now), null);
});

test("returns full inclusive cycle bounds, including current and prior cycle around payday", () => {
  const afterPayday = localDate(2026, 11, 25);
  assert.deepEqual(getPeriodRange("cycle:0", 25, afterPayday), { startISO: "2026-11-25", endISO: "2026-12-24" });
  assert.deepEqual(getPeriodRange("cycle:-1", 25, afterPayday), { startISO: "2026-10-25", endISO: "2026-11-24" });
  assert.deepEqual(getPeriodRange("cycle:-2", 25, afterPayday), { startISO: "2026-09-25", endISO: "2026-10-24" });

  const beforePayday = localDate(2026, 11, 24);
  assert.deepEqual(getPeriodRange("cycle:0", 25, beforePayday), { startISO: "2026-10-25", endISO: "2026-11-24" });
  assert.deepEqual(getPeriodRange("cycle:-1", 25, beforePayday), { startISO: "2026-09-25", endISO: "2026-10-24" });
});

test("cycle day one and year rollover yield whole selected cycles", () => {
  const december = localDate(2026, 12, 15);
  assert.deepEqual(getPeriodRange("cycle:0", 1, december), { startISO: "2026-12-01", endISO: "2026-12-31" });
  assert.deepEqual(getPeriodRange("cycle:-1", 1, december), { startISO: "2026-11-01", endISO: "2026-11-30" });
  assert.deepEqual(getPeriodRange("cycle:0", 28, localDate(2027, 1, 31)), { startISO: "2027-01-28", endISO: "2027-02-27" });
  assert.deepEqual(getPeriodRange("cycle:-1", 28, localDate(2027, 1, 31)), { startISO: "2026-12-28", endISO: "2027-01-27" });
});

test("absolute calendar-month keys return actual full month bounds, including leap day", () => {
  const now = localDate(2026, 12, 15);
  assert.deepEqual(getPeriodRange("month:2024-02", 25, now), { startISO: "2024-02-01", endISO: "2024-02-29" });
  assert.deepEqual(getPeriodRange("month:2023-02", 25, now), { startISO: "2023-02-01", endISO: "2023-02-28" });
  assert.deepEqual(getPeriodRange("month:2026-12", 25, now), { startISO: "2026-12-01", endISO: "2026-12-31" });
});

test("date-only calendar ranges remain stable across local DST transitions", () => {
  const beforeSpring = localDate(2026, 3, 7);
  const afterSpring = localDate(2026, 3, 9);
  assert.equal(afterSpring.getTime() - beforeSpring.getTime(), 47 * 60 * 60 * 1000);
  assert.deepEqual(getPeriodRange("month:2026-03", 25, localDate(2026, 3, 8)), { startISO: "2026-03-01", endISO: "2026-03-31" });
  assert.equal(normalizeDateOnly("Yesterday", localDate(2026, 3, 8)), "2026-03-07");

  const beforeFall = localDate(2026, 10, 31);
  const afterFall = localDate(2026, 11, 2);
  assert.equal(afterFall.getTime() - beforeFall.getTime(), 49 * 60 * 60 * 1000);
  assert.deepEqual(getPeriodRange("month:2026-11", 25, localDate(2026, 11, 1)), { startISO: "2026-11-01", endISO: "2026-11-30" });
  assert.equal(normalizeDateOnly("Yesterday", localDate(2026, 11, 1)), "2026-10-31");
});

test("rejects malformed keys, invalid cycle days, invalid clocks, and year overflow", () => {
  const now = localDate(2026, 6, 12);
  for (const key of ["cycle:1", "cycle:-0", "cycle:01", "cycle:-01", "cycle:1.5", "month:2026-00", "month:2026-13", "month:0000-01", "month:10000-01", "month:2026-2"]) {
    assert.equal(getPeriodRange(key, 1, now), null, key);
  }
  for (const cycleDay of [0, -1, 29, 1.5, Number.NaN]) assert.equal(getPeriodRange("cycle:0", cycleDay, now), null);
  assert.equal(getPeriodRange("month:2026-06", 1, new Date(Number.NaN)), null);
  assert.equal(getPeriodRange("cycle:0", 2, localDate(1, 1, 1)), null, "current-cycle calculation cannot underflow before year 0001");
  assert.equal(getPeriodRange("cycle:-1", 1, localDate(1, 1, 15)), null, "prior cycle cannot underflow before year 0001");
  assert.equal(getPeriodRange("cycle:0", 28, localDate(9999, 12, 31)), null, "next cycle cannot overflow beyond year 9999");
});

test("queries inclusive expense-only membership and returns the exact rows and safe total", () => {
  const now = localDate(2026, 4, 10);
  const rows = [
    transaction("start", "expense", "2026-04-01", 700),
    transaction("end", "expense", "2026-04-30", 900),
    transaction("before", "expense", "2026-03-31", 100),
    transaction("after", "expense", "2026-05-01", 200),
    transaction("income", "income", "2026-04-12", 50_000),
    transaction("transfer", "transfer", "2026-04-12", 60_000),
    transaction("futureIncome", "income", "not-a-date", Number.MAX_SAFE_INTEGER + 1),
  ];
  const result = queryExpensePeriod(rows, "month:2026-04", 1, now);
  assert.equal(result.available, true);
  if (result.available) {
    assert.deepEqual(result.range, { startISO: "2026-04-01", endISO: "2026-04-30" });
    assert.deepEqual(result.transactions.map(({ id }) => id), ["start", "end"]);
    assert.equal(result.total, 1_600);
  }
});

test("loaded empty periods are zero, while malformed expense dates/amounts and overflow are unavailable", () => {
  const now = localDate(2026, 4, 10);
  const empty = queryExpensePeriod([], "month:2026-04", 1, now);
  assert.deepEqual(empty, { available: true, key: "month:2026-04", range: { startISO: "2026-04-01", endISO: "2026-04-30" }, transactions: [], total: 0 });

  assert.deepEqual(queryExpensePeriod([transaction("bad-date", "expense", "2026-02-30", 500)], "month:2026-04", 1, now), {
    available: false, key: "month:2026-04", reason: "invalid-date",
  });
  assert.deepEqual(queryExpensePeriod([transaction("bad-amount", "expense", "2026-04-10", 0)], "month:2026-04", 1, now), {
    available: false, key: "month:2026-04", reason: "invalid-amount",
  });
  assert.deepEqual(queryExpensePeriod([transaction("out-of-range-bad-amount", "expense", "2026-03-31", 0)], "month:2026-04", 1, now), {
    available: true, key: "month:2026-04", range: { startISO: "2026-04-01", endISO: "2026-04-30" }, transactions: [], total: 0,
  });
  assert.deepEqual(queryExpensePeriod([
    transaction("large-a", "expense", "2026-04-10", Number.MAX_SAFE_INTEGER),
    transaction("large-b", "expense", "2026-04-10", 1),
  ], "month:2026-04", 1, now), { available: false, key: "month:2026-04", reason: "overflow" });
  assert.deepEqual(queryExpensePeriod([null], "month:2026-04", 1, now), { available: false, key: "month:2026-04", reason: "invalid-transaction" });
});
