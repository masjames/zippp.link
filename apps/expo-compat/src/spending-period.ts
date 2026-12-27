import type { DemoTransaction } from "./demo-api";

/** Stable selection IDs: cycle offsets are relative; month IDs are absolute YYYY-MM keys. */
export type PeriodKey = `cycle:${number}` | `month:${string}`;
export type DateOnlyRange = Readonly<{ startISO: string; endISO: string }>;
export type PeriodQuery =
  | { available: true; key: PeriodKey; range: DateOnlyRange; transactions: DemoTransaction[]; total: number }
  | { available: false; key: PeriodKey; reason: "invalid-period" | "invalid-date" | "invalid-amount" | "invalid-transaction" | "overflow" };

type CivilDate = { year: number; month: number; day: number };
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;

function isValidCivilDate({ year, month, day }: CivilDate): boolean {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR ||
      !Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1) return false;
  return day <= daysInMonth(year, month);
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

function formatDate(date: CivilDate): string {
  return `${String(date.year).padStart(4, "0")}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

function localDateOf(now: Date): CivilDate | null {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) return null;
  const result = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  return isValidCivilDate(result) ? result : null;
}

function parseISODate(value: string): CivilDate | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const result = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return isValidCivilDate(result) ? result : null;
}

function monthIndex(year: number, month: number): number {
  return year * 12 + month - 1;
}

function monthAtIndex(index: number): { year: number; month: number } | null {
  if (!Number.isSafeInteger(index)) return null;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  return year < MIN_YEAR || year > MAX_YEAR ? null : { year, month };
}

function shiftedMonth(year: number, month: number, offset: number): { year: number; month: number } | null {
  if (!Number.isSafeInteger(offset)) return null;
  const index = monthIndex(year, month) + offset;
  return Number.isSafeInteger(index) ? monthAtIndex(index) : null;
}

function previousMonth(year: number, month: number): { year: number; month: number } | null {
  return shiftedMonth(year, month, -1);
}

function parsePeriodKey(key: PeriodKey):
  | { kind: "cycle"; offset: number }
  | { kind: "month"; year: number; month: number }
  | null {
  if (typeof key !== "string") return null;
  const cycleMatch = /^cycle:(0|-[1-9]\d*)$/.exec(key);
  if (cycleMatch) {
    const offset = Number(cycleMatch[1]);
    return Number.isSafeInteger(offset) && offset <= 0 ? { kind: "cycle", offset } : null;
  }
  const monthMatch = /^month:(\d{4})-(\d{2})$/.exec(key);
  if (!monthMatch) return null;
  const year = Number(monthMatch[1]);
  const month = Number(monthMatch[2]);
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12) return null;
  return { kind: "month", year, month };
}

/** Normalize a stored date to strict local-calendar ISO. Legacy Today/Yesterday use the supplied clock. */
export function normalizeDateOnly(value: unknown, now: Date): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "Today" || trimmed === "Yesterday") {
    const today = localDateOf(now);
    if (!today) return null;
    if (trimmed === "Today") return formatDate(today);
    if (today.day > 1) return formatDate({ ...today, day: today.day - 1 });
    const priorMonth = previousMonth(today.year, today.month);
    if (!priorMonth) return null;
    return formatDate({ ...priorMonth, day: daysInMonth(priorMonth.year, priorMonth.month) });
  }
  const parsed = parseISODate(trimmed);
  return parsed ? formatDate(parsed) : null;
}

/** Return full, inclusive bounds for a payday cycle or absolute calendar month. */
export function getPeriodRange(key: PeriodKey, cycleDay: number, now: Date): DateOnlyRange | null {
  const selection = parsePeriodKey(key);
  const today = localDateOf(now);
  if (!selection || !today) return null;

  if (selection.kind === "month") {
    return {
      startISO: formatDate({ year: selection.year, month: selection.month, day: 1 }),
      endISO: formatDate({ year: selection.year, month: selection.month, day: daysInMonth(selection.year, selection.month) }),
    };
  }

  if (!Number.isInteger(cycleDay) || cycleDay < 1 || cycleDay > 28) return null;
  const thisMonth = monthIndex(today.year, today.month);
  const currentStartMonth = thisMonth - (today.day < cycleDay ? 1 : 0);
  const startMonth = monthAtIndex(currentStartMonth + selection.offset);
  if (!startMonth) return null;
  const start = { ...startMonth, day: cycleDay };

  if (cycleDay === 1) {
    return { startISO: formatDate(start), endISO: formatDate({ ...startMonth, day: daysInMonth(startMonth.year, startMonth.month) }) };
  }
  const endMonth = shiftedMonth(startMonth.year, startMonth.month, 1);
  if (!endMonth) return null;
  const end = { ...endMonth, day: cycleDay - 1 };
  if (!isValidCivilDate(start) || !isValidCivilDate(end) || formatDate(start) > formatDate(end)) return null;
  return { startISO: formatDate(start), endISO: formatDate(end) };
}

function unavailable(key: PeriodKey, reason: Extract<PeriodQuery, { available: false }>['reason']): PeriodQuery {
  return { available: false, key, reason };
}

/** Query only expenses, returning one safe total and the exact rows used to compute it. */
export function queryExpensePeriod(
  transactions: readonly DemoTransaction[],
  key: PeriodKey,
  cycleDay: number,
  now: Date,
): PeriodQuery {
  const range = getPeriodRange(key, cycleDay, now);
  if (!range) return unavailable(key, "invalid-period");
  if (!Array.isArray(transactions)) return unavailable(key, "invalid-transaction");

  const matched: DemoTransaction[] = [];
  let total = 0;
  for (const candidate of transactions as readonly unknown[]) {
    if (!candidate || typeof candidate !== "object") return unavailable(key, "invalid-transaction");
    const transaction = candidate as Partial<DemoTransaction>;
    if (transaction.kind !== "expense" && transaction.kind !== "income" && transaction.kind !== "transfer") {
      return unavailable(key, "invalid-transaction");
    }
    if (transaction.kind !== "expense") continue;

    const date = normalizeDateOnly(transaction.date, now);
    if (!date) return unavailable(key, "invalid-date");
    if (date < range.startISO || date > range.endISO) continue;
    if (!Number.isSafeInteger(transaction.amount) || (transaction.amount as number) <= 0) return unavailable(key, "invalid-amount");
    const nextTotal = total + (transaction.amount as number);
    if (!Number.isSafeInteger(nextTotal)) return unavailable(key, "overflow");
    total = nextTotal;
    matched.push(candidate as DemoTransaction);
  }
  return { available: true, key, range, transactions: matched, total };
}
