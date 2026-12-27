// Pure ledger command reducer shared by the synthetic local service and the
// connected (user Sheet) ledger. Storage, auth and idempotency live in callers.
import { randomUUID } from "node:crypto";
import { existingStatementKeys, statementKey } from "../local-finance/statement";
import { STATEMENT_MAX_ROWS, type StatementPreview } from "../../../apps/expo-compat/src/statement-types.ts";
import {
  addDemoTransaction, approveDemoReceipt, createDemoState, demoLocalDate,
  discardDemoReceipt, editDemoReceipt, isDemoReceiptDate, mockScanDemoReceipt,
  addDemoAccount, applyDemoCashAdjustment, editDemoTransaction, editDemoTransactionDate, reverseDemoTransaction, saveDemoReceiptDraft,
  addDemoBill, editDemoBill, isDemoBillDate, payDemoBill, setDemoCycleDay, transferDemoMoney, contributeToDemoGoal, updateDemoGoal,
  saveDemoCheckIn, saveDemoCoachingChoice,
  MAX_CYCLE_DAY, MOCK_DEMO_RECEIPT_AMOUNT, type DemoState,
} from "../../../apps/expo-compat/src/demo-api.ts";

export const MAX_AMOUNT = 1_000_000_000_000;
export type JsonObject = Record<string, unknown>;
export class LedgerError extends Error {
  status: number;
  constructor(code: string, status = 400) { super(code); this.status = status; }
}
export function fail(code = "INVALID_REQUEST", status = 400): never { throw new LedgerError(code, status); }
export function object(value: unknown): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail();
  return value as JsonObject;
}
export function fields(value: JsonObject, keys: string[]) {
  if (Object.keys(value).some((key) => !keys.includes(key))) fail();
}
export function string(value: unknown, optional = false): string {
  if (typeof value !== "string" || value.length > 200 || (!optional && !value.trim())) return fail();
  return value.trim();
}
function amount(value: unknown, allowZero = false): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < (allowZero ? 0 : 1) || value > MAX_AMOUNT) return fail();
  return value;
}
function date(value: unknown): string {
  const result = string(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || !isDemoReceiptDate(result)) fail();
  return result;
}
function dateOnly(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail();
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1) fail();
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = month === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
  if (day > days) fail();
  return value;
}
export function account(state: DemoState, value: unknown): string {
  const id = string(value);
  if (!state.accounts.some((item) => item.id === id)) fail("ACCOUNT_NOT_FOUND", 404);
  return id;
}
function correction(state: DemoState, input: JsonObject, draft = false) {
  fields(input, ["title", "amount", "date", "accountId"]);
  return { title: string(input.title, draft), amount: amount(input.amount, draft),
    date: draft ? string(input.date, true) : date(input.date), accountId: account(state, input.accountId) };
}

export type LedgerDeps = {
  mode: "local" | "connected";
  takeStatementPreview?: (previewId: string) => StatementPreview | null;
  clearStatementPreview?: () => void;
};

/** Apply one validated command. Returns the same state object when nothing changed. */
export function applyLedgerCommand(state: DemoState, command: JsonObject, deps: LedgerDeps): { next: DemoState; entityId: string | null } {
  fields(command, ["type", "input", "receiptId", "transactionId", "billId"]);
  const input = object(command.input ?? {});
  let next = state;
  let entityId: string | null = null;
  switch (command.type) {
    case "statement.import": {
  fields(input, ["previewId", "selected"]);
  const previewId = string(input.previewId);
  const selected = input.selected;
  if (!Array.isArray(selected) || selected.length === 0 || selected.length > STATEMENT_MAX_ROWS ||
  selected.some((index) => !Number.isSafeInteger(index)) || new Set(selected).size !== selected.length) fail();
  const draft = deps.takeStatementPreview?.(previewId) ?? null;
  if (!draft || draft.id !== previewId) fail("STATEMENT_REVIEW_EXPIRED", 409);
  const accountId = account(state, draft.accountId);
  const seen = existingStatementKeys(state.transactions);
  const rows = draft.rows.filter((row) => selected.includes(row.index));
  if (rows.length !== selected.length || rows.some((row) => row.duplicate)) fail("STATEMENT_INVALID_SELECTION", 400);
  for (const row of rows) {
    const signature = statementKey(accountId, row);
    if (seen.has(signature)) fail("STATEMENT_DUPLICATES_CHANGED", 409);
    seen.add(signature);
    next = addDemoTransaction(next, { accountId, title: row.title, category: row.category,
  kind: row.kind, amount: row.amount, date: row.date });
    next.transactions[0] = { ...next.transactions[0], id: randomUUID(), statementKey: signature };
  }
  entityId = previewId;
  deps.clearStatementPreview?.();
  break;
    }
    case "settings.update": {
  fields(input, ["key", "value"]);
  const { key, value } = input;
  if (key === "language" && (value === "en" || value === "id")) {
    if ((state.settings.language ?? "en") !== value) next = { ...state, settings: { ...state.settings, language: value } };
  } else if ((key === "notifications" || key === "coaching") && typeof value === "boolean") {
    if (state.settings[key] !== value) next = { ...state, settings: { ...state.settings, [key]: value } };
  } else {
    fail("INVALID_SETTING");
  }
  break;
    }
    case "coaching.respond": {
  fields(input, ["choice"]);
  if (input.choice !== "helpful" && input.choice !== "skip") fail("INVALID_COACHING_CHOICE");
  if (!state.settings.coaching) fail("COACHING_DISABLED", 409);
  next = saveDemoCoachingChoice(state, input.choice);
  break;
    }
    case "wellbeing.checkin": {
  fields(input, ["answer"]);
  if (input.answer !== "steady" && input.answer !== "concern") fail("INVALID_CHECKIN");
  next = saveDemoCheckIn(state, input.answer);
  break;
    }
    case "goal.update": {
  fields(input, ["name", "target"]);
  if (input.name === undefined && input.target === undefined) fail();
  const name = input.name === undefined ? state.goal.name : string(input.name);
  const target = input.target === undefined ? state.goal.target : amount(input.target);
  if (name !== state.goal.name || target !== state.goal.target) next = updateDemoGoal(state, { name, target });
  break;
    }
    case "goal.contribute": {
  fields(input, ["fromId", "amount"]);
  const fromId = account(state, input.fromId);
  const source = state.accounts.find((item) => item.id === fromId);
  const savings = state.accounts.find((item) => item.id === state.goal.accountId);
  if (!source || source.kind === "savings" || savings?.kind !== "savings") fail("INVALID_GOAL_ACCOUNT");
  next = contributeToDemoGoal(state, amount(input.amount), fromId);
  if (next === state) fail("INSUFFICIENT_BALANCE", 409);
  entityId = randomUUID();
  next.transactions[0].id = entityId;
  break;
    }
    case "cashflow.cycle": {
  fields(input, ["day"]);
  const day = amount(input.day);
  if (day > MAX_CYCLE_DAY) fail("INVALID_CYCLE_DAY");
  if (day !== state.settings.cycleDay) next = setDemoCycleDay(state, day);
  break;
    }
    case "bill.create":
    case "bill.edit": {
  const editing = command.type === "bill.edit";
  const keys = ["title", "amount", "date", "recurring", "reminder"];
  fields(input, editing ? [...keys, "version"] : keys);
  const { recurring, reminder } = input;
  if (typeof recurring !== "boolean" || typeof reminder !== "boolean") fail();
  const details = { title: string(input.title), amount: amount(input.amount),
    date: string(input.date), recurring, reminder };
  if (editing) {
    entityId = string(command.billId);
    const bill = state.bills.find((item) => item.id === entityId);
    if (!bill) fail("BILL_NOT_FOUND", 404);
    if (bill.paid) fail("BILL_ALREADY_PAID", 409);
    if (!Number.isSafeInteger(input.version) || Number(input.version) < 0) fail();
    if (input.version !== (bill.version ?? 0)) fail("BILL_CHANGED", 409);
    if (!isDemoBillDate(details.date, recurring, bill.date)) fail();
    next = editDemoBill(state, entityId, details);
  } else {
    if (!isDemoBillDate(details.date, recurring)) fail();
    next = addDemoBill(state, details);
    entityId = randomUUID();
    next.bills[0].id = entityId;
  }
  break;
    }
    case "bill.pay": {
  fields(input, ["accountId", "version"]);
  const id = string(command.billId);
  const bill = state.bills.find((item) => item.id === id);
  if (!bill) fail("BILL_NOT_FOUND", 404);
  const accountId = account(state, input.accountId);
  if (bill.paid) fail("BILL_ALREADY_PAID", 409);
  if (input.version !== undefined) {
    if (!Number.isSafeInteger(input.version) || Number(input.version) < 0) fail();
    if (input.version !== (bill.version ?? 0)) fail("BILL_CHANGED", 409);
  }
  next = payDemoBill(state, id, accountId, randomUUID());
  if (next === state) fail();
  entityId = randomUUID();
  next.transactions[0].id = entityId;
  break;
    }
    case "onboarding.complete":
    case "account.create": {
  fields(input, ["name", "kind", "balance"]);
  const onboarding = command.type === "onboarding.complete";
  const hasAccount = Object.keys(input).length > 0;
  if (onboarding && state.settings.onboardingComplete !== false) {
    if (hasAccount) fail("ONBOARDING_COMPLETE", 409);
    break;
  }
  if (!onboarding || hasAccount) {
    const { kind } = input;
    if (kind !== "bank" && kind !== "wallet" && kind !== "cash" && kind !== "savings") fail();
    if (onboarding && kind === "savings") fail();
    next = addDemoAccount(state, { name: string(input.name), kind, balance: amount(input.balance, true) });
    entityId = randomUUID();
    next.accounts[next.accounts.length - 1].id = entityId;
  }
  if (onboarding) next = { ...next, settings: { ...next.settings, onboardingComplete: true } };
  break;
    }
    case "cash.adjust": {
  if (deps.mode !== "local") fail("UNKNOWN_COMMAND");
  fields(input, ["accountId", "expectedBalance", "countedBalance"]);
  const accountId = account(state, input.accountId);
  const current = state.accounts.find((item) => item.id === accountId)!;
  if (current.kind !== "cash") fail("CASH_ACCOUNT_REQUIRED");
  const expectedBalance = input.expectedBalance;
  const countedBalance = input.countedBalance;
  if (!Number.isSafeInteger(expectedBalance) || !Number.isSafeInteger(current.balance)) fail();
  if (typeof countedBalance !== "number" || !Number.isSafeInteger(countedBalance) || countedBalance < 0) fail();
  if (expectedBalance !== current.balance) fail("CASH_BALANCE_CHANGED", 409);
  const delta = countedBalance - current.balance;
  if (!Number.isSafeInteger(delta)) fail("AMOUNT_OVERFLOW");
  if (delta === 0) fail("NO_CASH_DIFFERENCE", 409);
  const adjustment = { id: randomUUID(), accountId, expectedBalance: current.balance, countedBalance,
    delta, createdAt: new Date().toISOString() };
  next = applyDemoCashAdjustment(state, adjustment);
  if (next === state) fail("CASH_ADJUSTMENT_REJECTED", 409);
  entityId = adjustment.id;
  break;
    }
    case "account.rename": {
  if (deps.mode !== "local") fail("UNKNOWN_COMMAND");
  fields(input, ["accountId", "expectedName", "name"]);
  const id = account(state, input.accountId);
  const current = state.accounts.find((item) => item.id === id)!;
  if (typeof input.expectedName !== "string" || input.expectedName.length > 200 || !input.expectedName.trim()) fail();
  const expectedName = input.expectedName;
  const name = string(input.name);
  if (current.name !== expectedName) fail("ACCOUNT_CHANGED", 409);
  if (name !== current.name) next = { ...state, accounts: state.accounts.map((item) => item.id === id ? { ...item, name } : item) };
  entityId = id;
  break;
    }
    case "account.transfer": {
  fields(input, ["fromId", "toId", "amount"]);
  const fromId = account(state, input.fromId);
  const toId = account(state, input.toId);
  if (fromId === toId) fail("SAME_ACCOUNT");
  next = transferDemoMoney(state, fromId, toId, amount(input.amount));
  if (next === state) fail("INSUFFICIENT_BALANCE", 409);
  entityId = randomUUID();
  next.transactions[0].id = entityId;
  break;
    }
    case "transaction.create": {
  fields(input, ["title", "amount", "date", "accountId", "category", "kind"]);
  if (input.kind !== "expense" && input.kind !== "income") fail();
  next = addDemoTransaction(state, { title: string(input.title), amount: amount(input.amount), date: date(input.date),
    accountId: account(state, input.accountId), category: string(input.category, true), kind: input.kind as "expense" | "income" });
  entityId = randomUUID();
  next.transactions[0].id = entityId;
  break;
    }
    case "transaction.edit":
    case "transaction.undo": {
  entityId = string(command.transactionId);
  const transaction = state.transactions.find((item) => item.id === entityId);
  if (!transaction) fail("TRANSACTION_NOT_FOUND", 404);
  if (!Number.isSafeInteger(input.version) || Number(input.version) < 0) fail();
  if (input.version !== (transaction.version ?? 0)) fail("TRANSACTION_CHANGED", 409);
  if (command.type === "transaction.edit") {
    const hasDate = Object.hasOwn(input, "date");
    fields(input, ["version", "title", "category", "amount", "accountId", ...(hasDate ? ["date"] : [])]);
    if (transaction.kind === "transfer") fail("TRANSFER_EDIT_UNSUPPORTED", 409);
    const corrected = {
      title: string(input.title), category: string(input.category, true),
      amount: amount(input.amount), accountId: account(state, input.accountId),
    };
    if (hasDate) {
      if (deps.mode !== "local") fail("TRANSACTION_DATE_UNSUPPORTED", 409);
      const correctedDate = dateOnly(input.date);
      if (transaction.kind !== "expense" || transaction.receiptId || transaction.statementKey || transaction.billId || transaction.nextBillId) {
        fail("TRANSACTION_DATE_UNSUPPORTED", 409);
      }
      if (corrected.title !== transaction.title || corrected.category !== transaction.category ||
          corrected.amount !== transaction.amount || corrected.accountId !== transaction.accountId) fail("DATE_ONLY_EDIT_REQUIRED");
      next = editDemoTransactionDate(state, entityId, correctedDate);
      if (next === state) fail("TRANSACTION_DATE_UNSUPPORTED", 409);
    } else {
      next = editDemoTransaction(state, entityId, corrected);
    }
  } else {
    fields(input, ["version"]);
    if (transaction.kind === "transfer") {
  const destination = state.accounts.find((item) => item.id === transaction.toAccountId);
  if (!destination || destination.balance < transaction.amount) fail("INSUFFICIENT_BALANCE", 409);
    }
    next = reverseDemoTransaction(state, entityId);
    if (next === state) fail("NEXT_PAYMENT_ALREADY_PAID", 409);
  }
  break;
    }
    case "receipt.mock": {
  if (deps.mode === "connected") fail("UNKNOWN_COMMAND");
  fields(input, ["accountId"]);
  // Synthetic fixture, never inferred from a photograph. UI translates this known data label.
  next = mockScanDemoReceipt(state, { title: "Groceries", amount: MOCK_DEMO_RECEIPT_AMOUNT, date: demoLocalDate(), accountId: account(state, input.accountId) });
  entityId = randomUUID();
  next.receipts[0].id = entityId;
  break;
    }
    case "receipt.update":
    case "receipt.approve":
    case "receipt.discard": {
  entityId = string(command.receiptId);
  const receipt = state.receipts.find((item) => item.id === entityId);
  if (!receipt) fail("RECEIPT_NOT_FOUND", 404);
  if (command.type === "receipt.discard") {
    fields(input, []);
    if (receipt.status !== "pending") fail("ALREADY_APPROVED", 409);
    next = discardDemoReceipt(state, entityId);
  } else {
    const corrected = correction(state, input, command.type === "receipt.update");
    if (receipt.status === "approved") {
  // A new retry key still cannot append the same receipt twice.
  if (command.type !== "receipt.approve" || Object.entries(corrected).some(([k, v]) => receipt[k as keyof typeof corrected] !== v)) fail("ALREADY_APPROVED", 409);
    } else if (command.type === "receipt.update") {
  next = saveDemoReceiptDraft(state, entityId, corrected);
    } else {
  next = approveDemoReceipt(editDemoReceipt(state, entityId, corrected), entityId, randomUUID());
  if (next === state || next.transactions.length !== state.transactions.length + 1) fail();
    }
  }
  break;
    }
    case "receipt.photo": {
  // Real capture: a pending receipt with only the photo link. Every field stays empty until the person reviews it.
  if (deps.mode !== "connected") fail("UNKNOWN_COMMAND");
  fields(input, ["accountId", "photoFileId"]);
  const photo = string(input.photoFileId);
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(photo)) fail("PHOTO_INVALID");
  const accountId = account(state, input.accountId);
  entityId = randomUUID();
  next = { ...state, receipts: [{ id: entityId, title: "", amount: 0, status: "pending", date: "", accountId, source: "photo", photoUri: `drive:${photo}` }, ...state.receipts] };
  break;
    }
    case "fixtures.reset":
  if (deps.mode === "connected") fail("UNKNOWN_COMMAND");
  fields(input, []);
  deps.clearStatementPreview?.();
  next = createDemoState();
  if (state.settings.onboardingComplete !== undefined) next.settings.onboardingComplete = state.settings.onboardingComplete;
  break;
    default: fail("UNKNOWN_COMMAND");
  }
  if (!Number.isSafeInteger(next.accounts.reduce((total, item) => total + Math.abs(item.balance), 0)) ||
  !Number.isSafeInteger(next.transactions.reduce((total, item) => total + item.amount, 0)) ||
  !Number.isSafeInteger(next.bills.reduce((total, item) => total + (item.paid ? 0 : item.amount), 0))) fail("AMOUNT_OVERFLOW");
  return { next, entityId };
}
