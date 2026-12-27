import type { DemoAccount, DemoBill } from "./demo-api";

export type CashflowForecast =
  | { available: true; spendable: number; obligations: number; remaining: number; nextCycleISO: string; includedBills: DemoBill[] }
  | { available: false; spendable: null; obligations: null; remaining: null; includedBills: [] };

const unavailable = (): CashflowForecast => ({ available: false, spendable: null, obligations: null, remaining: null, includedBills: [] });

function dayNumber(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const result = Date.UTC(year, month - 1, day);
  const date = new Date(result);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? result : null;
}

function cycleStart(today: Date, cycleDay: number): number | null {
  if (!Number.isInteger(cycleDay) || cycleDay < 1 || cycleDay > 28) return null;
  const current = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const month = today.getDate() < cycleDay ? today.getMonth() - 1 : today.getMonth();
  return Date.UTC(today.getFullYear(), month, cycleDay);
}

export function calculateCashflowForecast(accounts: DemoAccount[], bills: DemoBill[], cycleDay: number, today = new Date()): CashflowForecast {
  const start = cycleStart(today, cycleDay);
  if (start === null || !Number.isFinite(start)) return unavailable();
  const nextStart = new Date(start);
  nextStart.setUTCMonth(nextStart.getUTCMonth() + 1);
  const nextCycle = nextStart.getTime();
  if (!Number.isFinite(nextCycle) || nextStart.getUTCFullYear() > 9999) return unavailable();
  const nextCycleISO = nextStart.toISOString().slice(0, 10);
  let spendable = 0;
  for (const account of accounts) {
    if (account.kind === "savings") continue;
    if (!Number.isSafeInteger(account.balance)) return unavailable();
    spendable += account.balance;
    if (!Number.isSafeInteger(spendable)) return unavailable();
  }
  const includedBills: DemoBill[] = [];
  let obligations = 0;
  for (const bill of bills) {
    if (bill.paid) continue;
    const due = dayNumber(bill.date);
    if (due === null || !Number.isSafeInteger(bill.amount) || bill.amount <= 0) return unavailable();
    if (due >= nextCycle) continue;
    includedBills.push(bill);
    obligations += bill.amount;
    if (!Number.isSafeInteger(obligations)) return unavailable();
  }
  const remaining = spendable - obligations;
  if (!Number.isSafeInteger(remaining)) return unavailable();
  includedBills.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return { available: true, spendable, obligations, remaining, nextCycleISO, includedBills };
}
