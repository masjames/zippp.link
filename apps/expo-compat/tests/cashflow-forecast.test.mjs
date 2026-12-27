import test from "node:test";
import assert from "node:assert/strict";
import { calculateCashflowForecast } from "../src/cashflow-forecast.ts";

const today = new Date(2026, 4, 15, 12);
const accounts = [
  { id: "daily", name: "Daily", kind: "bank", balance: 2_000 },
  { id: "wallet", name: "Wallet", kind: "wallet", balance: 800 },
  { id: "savings", name: "Savings", kind: "savings", balance: 50_000 },
];
const bill = (id, date, amount = 100, paid = false) => ({ id, title: id, amount, date, recurring: false, reminder: false, paid });

test("includes overdue and before next-cycle bills, excludes boundary and paid dates", () => {
  const result = calculateCashflowForecast(accounts, [
    bill("overdue", "2026-05-02", 50), bill("due", "2026-05-20", 100),
    bill("boundary", "2026-06-01", 200), bill("paid", "legacy date", 999, true),
  ], 1, today);
  assert.deepEqual(result, { available: true, spendable: 2_800, obligations: 150, remaining: 2_650, nextCycleISO: "2026-06-01",
    includedBills: [bill("overdue", "2026-05-02", 50), bill("due", "2026-05-20", 100)] });
});

test("next-cycle date rolls across the year and fails closed beyond supported ISO years", () => {
  const december = new Date(2026, 11, 31, 12);
  const result = calculateCashflowForecast(accounts, [], 28, december);
  assert.equal(result.available, true);
  if (result.available) assert.equal(result.nextCycleISO, "2027-01-28");

  const yearEnd = new Date(Date.UTC(9999, 11, 31, 12));
  assert.equal(calculateCashflowForecast(accounts, [], 28, yearEnd).available, false);
});

test("uses the prior cycle when today is before the configured cycle day", () => {
  const result = calculateCashflowForecast(accounts, [bill("before-boundary", "2026-05-19"), bill("at-boundary", "2026-05-20")], 20, today);
  assert.equal(result.available, true);
  if (result.available) {
    assert.equal(result.nextCycleISO, "2026-05-20");
    assert.deepEqual(result.includedBills.map(({ id }) => id), ["before-boundary"]);
  }
});

test("an invalid unpaid date or amount makes forecast unavailable, while paid legacy records are ignored", () => {
  assert.equal(calculateCashflowForecast(accounts, [], 1, new Date(NaN)).available, false);
  assert.equal(calculateCashflowForecast(accounts, [bill("bad", "May 24")], 1, today).available, false);
  assert.equal(calculateCashflowForecast(accounts, [bill("bad", "2026-02-30")], 1, today).available, false);
  assert.equal(calculateCashflowForecast(accounts, [bill("bad", "2026-05-20", Number.MAX_SAFE_INTEGER + 1)], 1, today).available, false);
  assert.equal(calculateCashflowForecast(accounts, [bill("bad", "2026-05-20", 0)], 1, today).available, false);
  const result = calculateCashflowForecast(accounts, [bill("legacy", "Dec 02", 7, true)], 1, today);
  assert.equal(result.available, true);
});

test("rejects unsafe component balances and aggregate sums", () => {
  assert.equal(calculateCashflowForecast([{ ...accounts[0], balance: Number.MAX_SAFE_INTEGER + 1 }], [], 1, today).available, false);
  assert.equal(calculateCashflowForecast([{ ...accounts[0], balance: Number.MAX_SAFE_INTEGER }, { ...accounts[1], balance: 1 }], [], 1, today).available, false);
  assert.equal(calculateCashflowForecast(accounts, [bill("large-a", "2026-05-10", Number.MAX_SAFE_INTEGER), bill("large-b", "2026-05-11", 1)], 1, today).available, false);
});
