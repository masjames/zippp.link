// Pure conversion between the app ledger state and readable Sheet tabs.
// Fail closed: a row that cannot be read stops the read instead of guessing.
import type { DemoAccount, DemoBill, DemoReceipt, DemoState, DemoTransaction } from "../../../apps/expo-compat/src/demo-api.ts";

export const LEDGER_TEMPLATE = "zippp-ledger-v1";
export const TABS = {
  accounts: { name: "Accounts", headers: ["ID", "Name", "Kind", "Balance"] },
  transactions: { name: "Transactions", headers: ["ID", "Date", "Kind", "Title", "Category", "Amount", "Account ID", "To account ID", "Bill ID", "Next bill ID", "Receipt ID", "Statement key", "Version"] },
  bills: { name: "Bills", headers: ["ID", "Title", "Amount", "Due", "Recurring", "Reminder", "Paid", "Recurring day", "Version"] },
  receipts: { name: "Receipts", headers: ["ID", "Status", "Title", "Amount", "Date", "Account ID", "Source", "Photo", "Transaction ID"] },
  settings: { name: "Settings", headers: ["Key", "Value"] },
  journal: { name: "Journal", headers: ["Kind", "Value"] },
  ops: { name: "_zippp_ops", headers: ["Key", "Fingerprint", "Entity", "At"] },
} as const;
export type TabKey = keyof typeof TABS;
export type Cell = string | number | boolean;
export type Workbook = Record<TabKey, Cell[][]>;
export type Op = { key: string; fingerprint: string; entity: string | null; at: string };
export const MAX_OPS = 500;

export class LedgerFormatError extends Error {
  constructor(readonly tab: string, readonly row: number) { super(`LEDGER_UNREADABLE:${tab}:${row}`); }
}

const ACCOUNT_KINDS = ["bank", "wallet", "cash", "savings"] as const;
const TX_KINDS = ["expense", "income", "transfer"] as const;

function text(v: unknown): string { return v === null || v === undefined ? "" : String(v).trim(); }
function int(v: unknown, tab: string, row: number, allowNegative = false): number {
  const n = typeof v === "number" ? v : typeof v === "string" && /^-?\d+$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (!Number.isSafeInteger(n) || (!allowNegative && n < 0)) throw new LedgerFormatError(tab, row);
  return n;
}
function optInt(v: unknown, tab: string, row: number): number | undefined { return text(v) === "" ? undefined : int(v, tab, row); }
function bool(v: unknown, tab: string, row: number): boolean {
  if (typeof v === "boolean") return v;
  const t = text(v).toUpperCase();
  if (t === "TRUE") return true;
  if (t === "FALSE" || t === "") return false;
  throw new LedgerFormatError(tab, row);
}
function oneOf<T extends string>(v: unknown, options: readonly T[], tab: string, row: number): T {
  const t = text(v) as T;
  if (!options.includes(t)) throw new LedgerFormatError(tab, row);
  return t;
}
function required(v: unknown, tab: string, row: number): string {
  const t = text(v);
  if (!t) throw new LedgerFormatError(tab, row);
  return t;
}
const opt = (v: unknown) => text(v) || undefined;

function body(rows: unknown[][] | undefined, tab: TabKey): unknown[][] {
  const all = rows ?? [];
  const header = (all[0] ?? []).map(text);
  const expected = TABS[tab].headers;
  if (expected.some((h, i) => header[i] !== h)) throw new LedgerFormatError(TABS[tab].name, 1);
  return all.slice(1).filter((r) => r.some((c) => text(c) !== ""));
}

/** Parse a workbook read with UNFORMATTED_VALUE into app state, revision and recent operations. */
export function parseWorkbook(values: Partial<Record<TabKey, unknown[][]>>): { state: DemoState; revision: number; updatedAt: string; ops: Op[] } {
  const accounts: DemoAccount[] = body(values.accounts, "accounts").map((r, i) => ({
    id: required(r[0], "Accounts", i + 2), name: required(r[1], "Accounts", i + 2),
    kind: oneOf(r[2], ACCOUNT_KINDS, "Accounts", i + 2), balance: int(r[3], "Accounts", i + 2, true),
  }));
  const transactions: DemoTransaction[] = body(values.transactions, "transactions").map((r, i) => {
    const row = i + 2, tab = "Transactions";
    const date = required(r[1], tab, row);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new LedgerFormatError(tab, row);
    return { id: required(r[0], tab, row), date, kind: oneOf(r[2], TX_KINDS, tab, row), title: text(r[3]), category: text(r[4]),
      amount: int(r[5], tab, row), accountId: required(r[6], tab, row), toAccountId: opt(r[7]), billId: opt(r[8]), nextBillId: opt(r[9]),
      receiptId: opt(r[10]), statementKey: opt(r[11]), version: optInt(r[12], tab, row) };
  });
  const bills: DemoBill[] = body(values.bills, "bills").map((r, i) => {
    const row = i + 2, tab = "Bills";
    return { id: required(r[0], tab, row), title: required(r[1], tab, row), amount: int(r[2], tab, row), date: required(r[3], tab, row),
      recurring: bool(r[4], tab, row), reminder: bool(r[5], tab, row), paid: bool(r[6], tab, row),
      recurringDay: optInt(r[7], tab, row), version: optInt(r[8], tab, row) };
  });
  const receipts: DemoReceipt[] = body(values.receipts, "receipts").map((r, i) => {
    const row = i + 2, tab = "Receipts";
    return { id: required(r[0], tab, row), status: oneOf(r[1], ["pending", "approved"] as const, tab, row), title: text(r[2]),
      amount: int(r[3] === "" || r[3] === undefined ? 0 : r[3], tab, row), date: text(r[4]), accountId: required(r[5], tab, row),
      source: text(r[6]) ? oneOf(r[6], ["manual", "photo", "mock"] as const, tab, row) : undefined, photoUri: opt(r[7]), transactionId: opt(r[8]) };
  });
  const settings = new Map(body(values.settings, "settings").map((r) => [text(r[0]), r[1]] as const));
  const s = (k: string) => settings.get(k);
  const lang = text(s("language"));
  const onboarding = text(s("onboardingComplete"));
  const state: DemoState = {
    accounts, transactions, cashAdjustments: [], receipts, bills,
    goal: { name: text(s("goal.name")), target: text(s("goal.target")) ? int(s("goal.target"), "Settings", 0) : 0, accountId: text(s("goal.accountId")) },
    settings: {
      notifications: bool(s("notifications"), "Settings", 0), coaching: bool(s("coaching"), "Settings", 0),
      cycleDay: text(s("cycleDay")) ? int(s("cycleDay"), "Settings", 0) : 1,
      ...(lang === "en" || lang === "id" ? { language: lang } : {}),
      ...(onboarding ? { onboardingComplete: bool(onboarding, "Settings", 0) } : {}),
    },
    checkIns: [], coachingChoices: [],
  };
  for (const r of body(values.journal, "journal")) {
    const kind = text(r[0]);
    if (kind === "checkin") state.checkIns.push(text(r[1]));
    else if (kind === "coaching") state.coachingChoices.push(text(r[1]));
  }
  const ops: Op[] = body(values.ops, "ops").map((r) => ({ key: text(r[0]), fingerprint: text(r[1]), entity: text(r[2]) || null, at: text(r[3]) }));
  return { state, revision: text(s("revision")) ? int(s("revision"), "Settings", 0) : 0, updatedAt: text(s("updatedAt")), ops };
}

const b = (v: boolean | undefined) => (v ? "TRUE" : "FALSE");
const n = (v: number | undefined) => (v === undefined ? "" : v);

/** Serialize state into full tab contents (header row first). */
export function serializeWorkbook(state: DemoState, revision: number, updatedAt: string, ops: Op[]): Workbook {
  return {
    accounts: [[...TABS.accounts.headers], ...state.accounts.map((a) => [a.id, a.name, a.kind, a.balance])],
    transactions: [[...TABS.transactions.headers], ...state.transactions.map((t) => [t.id, t.date, t.kind, t.title, t.category, t.amount, t.accountId,
      t.toAccountId ?? "", t.billId ?? "", t.nextBillId ?? "", t.receiptId ?? "", t.statementKey ?? "", n(t.version)])],
    bills: [[...TABS.bills.headers], ...state.bills.map((x) => [x.id, x.title, x.amount, x.date, b(x.recurring), b(x.reminder), b(x.paid), n(x.recurringDay), n(x.version)])],
    receipts: [[...TABS.receipts.headers], ...state.receipts.map((r) => [r.id, r.status, r.title, r.amount, r.date, r.accountId, r.source ?? "",
      r.photoUri?.startsWith("drive:") ? r.photoUri : "", r.transactionId ?? ""])],
    settings: [[...TABS.settings.headers],
      ["revision", revision], ["updatedAt", updatedAt], ["cycleDay", state.settings.cycleDay],
      ["language", state.settings.language ?? ""], ["notifications", b(state.settings.notifications)], ["coaching", b(state.settings.coaching)],
      ["onboardingComplete", state.settings.onboardingComplete === undefined ? "" : b(state.settings.onboardingComplete)],
      ["goal.name", state.goal.name], ["goal.target", state.goal.target], ["goal.accountId", state.goal.accountId]],
    journal: [[...TABS.journal.headers], ...state.checkIns.map((v) => ["checkin", v]), ...state.coachingChoices.map((v) => ["coaching", v])],
    ops: [[...TABS.ops.headers], ...ops.slice(-MAX_OPS).map((o) => [o.key, o.fingerprint, o.entity ?? "", o.at])],
  };
}

/** A new user's starting ledger: no invented accounts or transactions. */
export function emptyLedgerState(): DemoState {
  return {
    accounts: [], transactions: [], cashAdjustments: [], receipts: [], bills: [],
    goal: { name: "", target: 0, accountId: "" },
    settings: { notifications: false, coaching: false, cycleDay: 1, onboardingComplete: false },
    checkIns: [], coachingChoices: [],
  };
}
