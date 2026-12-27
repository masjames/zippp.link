export type DemoAccount = { id: string; name: string; kind: "bank" | "wallet" | "cash" | "savings"; balance: number };
export type DemoTransaction = { id: string; title: string; category: string; amount: number; kind: "expense" | "income" | "transfer"; date: string; accountId: string; toAccountId?: string; billId?: string; nextBillId?: string; receiptId?: string; statementKey?: string; version?: number };
export type DemoReceipt = { id: string; title: string; amount: number; status: "pending" | "approved"; date: string; accountId: string; source?: "manual" | "photo" | "mock"; photoUri?: string; transactionId?: string };
export type DemoBill = { id: string; title: string; amount: number; date: string; recurring: boolean; reminder: boolean; paid: boolean; recurringDay?: number; version?: number };
export type DemoCashAdjustment = { id: string; accountId: string; expectedBalance: number; countedBalance: number; delta: number; createdAt: string };
type DemoBillInput = Pick<DemoBill, "title" | "amount" | "date" | "recurring" | "reminder">;
export const MAX_CYCLE_DAY = 28;
export type DemoState = {
  accounts: DemoAccount[];
  transactions: DemoTransaction[];
  /** Optional for compatibility with previously persisted local JSON snapshots. */
  cashAdjustments?: DemoCashAdjustment[];
  receipts: DemoReceipt[];
  bills: DemoBill[];
  goal: { name: string; target: number; accountId: string };
  settings: { notifications: boolean; coaching: boolean; cycleDay: number; language?: "en" | "id"; onboardingComplete?: boolean };
  checkIns: string[];
  coachingChoices: string[];
};

export function demoLocalDate(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function createDemoState(today = new Date()): DemoState {
  const dateOffset = (days: number) => demoLocalDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + days));
  const billDate = (days: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + days)
    .toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return {
    accounts: [
      { id: "daily", name: "Main bank", kind: "bank", balance: 3800000 },
      { id: "wallet", name: "E-wallet", kind: "wallet", balance: 350000 },
      { id: "cash", name: "Cash", kind: "cash", balance: 100000 },
      { id: "savings", name: "Savings bank", kind: "savings", balance: 850000 },
    ],
    transactions: [
      { id: "tx-1", title: "Lunch", category: "Food", amount: 42000, kind: "expense", date: dateOffset(0), accountId: "wallet" },
      { id: "tx-2", title: "Coffee", category: "Food", amount: 32000, kind: "expense", date: dateOffset(0), accountId: "wallet" },
      { id: "tx-3", title: "Fuel", category: "Transport", amount: 120000, kind: "expense", date: dateOffset(-1), accountId: "daily" },
      { id: "tx-4", title: "Groceries", category: "Groceries", amount: 95000, kind: "expense", date: dateOffset(-2), accountId: "daily" },
      { id: "tx-5", title: "Transport", category: "Transport", amount: 78000, kind: "expense", date: dateOffset(-3), accountId: "daily" },
      { id: "tx-6", title: "Dinner", category: "Food", amount: 87000, kind: "expense", date: dateOffset(-4), accountId: "wallet" },
      { id: "tx-7", title: "Software", category: "Other", amount: 158000, kind: "expense", date: dateOffset(-5), accountId: "daily" },
    ],
    cashAdjustments: [],
    receipts: [],
    bills: [
      { id: "bill-1", title: "Internet", amount: 280000, date: billDate(5), recurring: false, reminder: false, paid: false },
      { id: "bill-2", title: "Rent", amount: 1200000, date: billDate(10), recurring: false, reminder: false, paid: false },
    ],
    goal: { name: "Emergency buffer", target: 3000000, accountId: "savings" },
    settings: { notifications: false, coaching: false, cycleDay: 1 },
    checkIns: [],
    coachingChoices: [],
  };
}

export function resetDemoState(): DemoState { return createDemoState(); }

// Demo dates use local calendar days; unrecognized dates never enter a total.
function demoCalendarDay(value: string, now: Date): number | null {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (value === "Today") return today;
  if (value === "Yesterday") return today - 86400000;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day ? timestamp : null;
}

export function isDemoReceiptDate(value: string, now = new Date()): boolean {
  return demoCalendarDay(value.trim(), now) !== null;
}

export function demoTransactionsInPeriod(transactions: DemoTransaction[], period: "today" | "week" | "cycle", cycleDay: number, now = new Date()): DemoTransaction[] {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const weekday = new Date(today).getUTCDay();
  const cycleStartDay = Math.max(1, Math.min(28, Math.floor(cycleDay) || 1));
  const cycleMonth = now.getMonth() - (now.getDate() < cycleStartDay ? 1 : 0);
  const start = period === "today" ? today : period === "week" ? today - ((weekday + 6) % 7) * 86400000 : Date.UTC(now.getFullYear(), cycleMonth, cycleStartDay);
  return transactions.filter((transaction) => {
    const day = demoCalendarDay(transaction.date, now);
    return day !== null && day >= start && day <= today;
  });
}
function nextId(prefix: string, ids: string[]): string {
  const marker = `${prefix}-`;
  let max = 0;
  for (const id of ids) {
    if (!id.startsWith(marker)) continue;
    const value = Number(id.slice(marker.length));
    if (Number.isSafeInteger(value) && value > max) max = value;
  }
  return `${marker}${max + 1}`;
}

export function addDemoAccount(state: DemoState, input: { name: string; kind: DemoAccount["kind"]; balance: number }): DemoState {
  if (!input.name.trim() || !Number.isFinite(input.balance) || input.balance < 0) return state;
  const id = nextId("account", state.accounts.map((account) => account.id));
  return { ...state, accounts: [...state.accounts, { ...input, name: input.name.trim(), id }] };
}

export function addDemoTransaction(state: DemoState, input: { title: string; category: string; amount: number; kind: "expense" | "income"; accountId: string; date?: string }): DemoState {
  const account = state.accounts.find((item) => item.id === input.accountId);
  const day = demoCalendarDay(input.date?.trim() || demoLocalDate(), new Date());
  if (!account || !input.title.trim() || day === null || !Number.isFinite(input.amount) || input.amount <= 0) return state;
  const transaction = { ...input, title: input.title.trim(), id: nextId("tx", state.transactions.map((item) => item.id)), date: new Date(day).toISOString().slice(0, 10) };
  return {
    ...state,
    accounts: state.accounts.map((item) => item.id === account.id ? { ...item, balance: item.balance + (input.kind === "income" ? input.amount : -input.amount) } : item),
    transactions: [transaction, ...state.transactions],
  };
}

export function editDemoTransaction(state: DemoState, id: string, input: { title: string; category: string; amount: number; accountId: string }): DemoState {
  const current = state.transactions.find((item) => item.id === id);
  const target = state.accounts.find((item) => item.id === input.accountId);
  if (!current || current.kind === "transfer" || !target || !input.title.trim() || !Number.isFinite(input.amount) || input.amount <= 0) return state;
  const accounts = state.accounts.map((account) => {
    let balance = account.balance;
    if (account.id === current.accountId) balance += current.kind === "expense" ? current.amount : -current.amount;
    if (account.id === target.id) balance += current.kind === "expense" ? -input.amount : input.amount;
    return { ...account, balance };
  });
  return { ...state, accounts, transactions: state.transactions.map((item) => item.id === id ? { ...item, ...input, title: input.title.trim(), accountId: target.id, version: (item.version ?? 0) + 1 } : item) };
}

/** Correct only the date of a standalone manual expense; balances and all other fields are unchanged. */
function isStrictDemoDateOnly(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = month === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
  return day <= days;
}

export function editDemoTransactionDate(state: DemoState, id: string, date: string): DemoState {
  const current = state.transactions.find((item) => item.id === id);
  if (!current || current.kind !== "expense" || current.receiptId || current.statementKey || current.billId || current.nextBillId || !isStrictDemoDateOnly(date)) return state;
  return {
    ...state,
    transactions: state.transactions.map((item) => item.id === id
      ? { ...item, date, version: (item.version ?? 0) + 1 }
      : item),
  };
}

/** Append a validated neutral local adjustment without introducing a transaction kind. */
export function applyDemoCashAdjustment(state: DemoState, adjustment: DemoCashAdjustment): DemoState {
  const account = state.accounts.find((item) => item.id === adjustment.accountId);
  if ((state.cashAdjustments !== undefined && !Array.isArray(state.cashAdjustments)) || !account || account.kind !== "cash" || account.balance !== adjustment.expectedBalance ||
      !Number.isSafeInteger(adjustment.countedBalance) || adjustment.countedBalance < 0 ||
      !Number.isSafeInteger(adjustment.delta) || adjustment.delta === 0 ||
      adjustment.delta !== adjustment.countedBalance - adjustment.expectedBalance ||
      !Number.isSafeInteger(adjustment.expectedBalance)) return state;
  return {
    ...state,
    accounts: state.accounts.map((item) => item.id === account.id ? { ...item, balance: adjustment.countedBalance } : item),
    cashAdjustments: [...(state.cashAdjustments ?? []), adjustment],
  };
}

export function reverseDemoTransaction(state: DemoState, id: string): DemoState {
  const transaction = state.transactions.find((item) => item.id === id);
  if (!transaction) return state;
  const successor = state.bills.find((bill) => bill.id === transaction.nextBillId);
  if (successor?.paid) return state;
  const keepSuccessor = (successor?.version ?? 0) > 0;
  return {
    ...state,
    transactions: state.transactions.filter((item) => item.id !== id),
    bills: transaction.billId ? state.bills.filter((bill) => keepSuccessor || bill.id !== transaction.nextBillId)
      .map((bill) => {
        if (bill.id !== transaction.billId) return bill;
        if (!keepSuccessor) return { ...bill, paid: false };
        // An edited successor owns the schedule. Reopen this earlier occurrence once.
        const reopened = { ...bill, paid: false, recurring: false, version: (bill.version ?? 0) + 1 };
        delete reopened.recurringDay;
        return reopened;
      }) : state.bills,
    accounts: state.accounts.map((account) => {
      if (transaction.kind === "transfer") {
        if (account.id === transaction.accountId) return { ...account, balance: account.balance + transaction.amount };
        if (account.id === transaction.toAccountId) return { ...account, balance: account.balance - transaction.amount };
        return account;
      }
      if (account.id === transaction.accountId) return { ...account, balance: account.balance + (transaction.kind === "expense" ? transaction.amount : -transaction.amount) };
      return account;
    }),
  };
}

export function captureDemoReceipt(state: DemoState, input: { title: string; amount: number; date: string; accountId: string }): DemoState {
  return createPendingDemoReceipt(state, input, "manual");
}

export const MOCK_DEMO_RECEIPT_AMOUNT = 95000;

/** Local-only fixture scan. It never reads an image or calls a remote API. */
export function mockScanDemoReceipt(state: DemoState, input: { title: string; amount: number; date: string; accountId: string }): DemoState {
  return createPendingDemoReceipt(state, input, "mock");
}

function createPendingDemoReceipt(
  state: DemoState,
  input: { title: string; amount: number; date: string; accountId: string },
  source: NonNullable<DemoReceipt["source"]>,
): DemoState {
  const day = demoCalendarDay(input.date.trim(), new Date());
  if (!input.title.trim() || day === null || !Number.isFinite(input.amount) || input.amount <= 0 || !state.accounts.some((account) => account.id === input.accountId)) return state;
  const id = nextId("receipt", state.receipts.map((item) => item.id));
  return { ...state, receipts: [{ ...input, id, title: input.title.trim(), date: new Date(day).toISOString().slice(0, 10), status: "pending", accountId: input.accountId, source }, ...state.receipts] };
}

export function captureDemoPhoto(state: DemoState, photoUri: string, accountId: string): DemoState {
  if (!photoUri || !state.accounts.some((account) => account.id === accountId)) return state;
  const id = nextId("receipt", state.receipts.map((item) => item.id));
  return { ...state, receipts: [{ id, title: "", amount: 0, status: "pending", date: "", accountId, photoUri, source: "photo" }, ...state.receipts] };
}

export function saveDemoReceiptDraft(state: DemoState, id: string, input: { title: string; amount: number; date: string; accountId: string }): DemoState {
  if (!Number.isSafeInteger(input.amount) || input.amount < 0 || !state.accounts.some((account) => account.id === input.accountId) || !state.receipts.some((receipt) => receipt.id === id && receipt.status === "pending")) return state;
  return { ...state, receipts: state.receipts.map((receipt) => receipt.id === id ? { ...receipt, ...input, title: input.title.trim(), date: input.date.trim() } : receipt) };
}

export function editDemoReceipt(state: DemoState, id: string, input: { title: string; amount: number; date: string; accountId: string }): DemoState {
  if (!input.title.trim() || !isDemoReceiptDate(input.date) || !Number.isFinite(input.amount) || input.amount <= 0 || !state.accounts.some((account) => account.id === input.accountId)) return state;
  const day = demoCalendarDay(input.date.trim(), new Date());
  const normalizedDate = new Date(day!).toISOString().slice(0, 10);
  return { ...state, receipts: state.receipts.map((receipt) => receipt.id === id && receipt.status === "pending" ? { ...receipt, ...input, date: normalizedDate, title: input.title.trim() } : receipt) };
}

export function approveDemoReceipt(state: DemoState, id: string, transactionId = `receipt-tx-${id}`): DemoState {
  const receipt = state.receipts.find((item) => item.id === id && item.status === "pending");
  if (!receipt || !isDemoReceiptDate(receipt.date)) return state;
  const next = { ...state, receipts: state.receipts.map((item) => item.id === id ? { ...item, status: "approved" as const, transactionId } : item) };
  const result = addDemoTransaction(next, { title: receipt.title, category: "Shopping", amount: receipt.amount, kind: "expense", accountId: receipt.accountId });
  if (result === next) return state;
  return { ...result, transactions: result.transactions.map((transaction, index) => index === 0 ? { ...transaction, id: transactionId, date: receipt.date, receiptId: id } : transaction) };
}

export function discardDemoReceipt(state: DemoState, id: string): DemoState {
  if (!state.receipts.some((receipt) => receipt.id === id && receipt.status === "pending")) return state;
  return { ...state, receipts: state.receipts.filter((receipt) => receipt.id !== id) };
}

export function addDemoBill(state: DemoState, input: Omit<DemoBill, "id" | "paid">): DemoState {
  if (!input.title.trim() || !Number.isFinite(input.amount) || input.amount <= 0) return state;
  const id = nextId("bill", state.bills.map((item) => item.id));
  return { ...state, bills: [{ ...input, title: input.title.trim(), id, paid: false }, ...state.bills] };
}

export function isDemoBillDate(value: string, recurring: boolean, previousDate?: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return isDemoReceiptDate(value);
  // Older sample bills have a short date with no year. Preserve it until the user supplies a date.
  return !!value && !recurring && value === previousDate;
}

export function editDemoBill(state: DemoState, id: string, input: DemoBillInput): DemoState {
  const bill = state.bills.find((item) => item.id === id && !item.paid);
  const title = input.title.trim();
  if (!bill || !title || !Number.isSafeInteger(input.amount) || input.amount <= 0 ||
      !isDemoBillDate(input.date, input.recurring, bill.date)) return state;
  if (title === bill.title && input.amount === bill.amount && input.date === bill.date &&
      input.recurring === bill.recurring && input.reminder === bill.reminder) return state;
  const updated: DemoBill = { ...bill, ...input, title, version: (bill.version ?? 0) + 1 };
  if (!updated.recurring || updated.date !== bill.date) delete updated.recurringDay;
  return { ...state, bills: state.bills.map((item) => item.id === id ? updated : item) };
}

function nextMonthlyBill(bill: DemoBill, occurrenceId: string): DemoBill | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(bill.date);
  if (!bill.recurring || !parts || !isDemoReceiptDate(bill.date)) return null;
  const year = Number(parts[1]);
  const month = Number(parts[2]);
  const recurringDay = bill.recurringDay ?? Number(parts[3]);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const date = new Date(Date.UTC(year, month, Math.min(recurringDay, lastDay))).toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const { version: _version, ...occurrence } = bill;
  return { ...occurrence, id: occurrenceId, date, recurringDay, paid: false };
}

export function payDemoBill(state: DemoState, id: string, accountId: string, occurrenceId?: string): DemoState {
  const bill = state.bills.find((item) => item.id === id && !item.paid);
  if (!bill || !state.accounts.some((account) => account.id === accountId)) return state;
  const next = { ...state, bills: state.bills.map((item) => item.id === id ? { ...item, paid: true } : item) };
  const result = addDemoTransaction(next, { title: bill.title, category: "Bills", amount: bill.amount, kind: "expense", accountId });
  if (result === next) return state;
  const successor = nextMonthlyBill(bill, occurrenceId ?? nextId("bill", state.bills.map((item) => item.id)));
  return {
    ...result,
    bills: successor ? [...result.bills, successor] : result.bills,
    transactions: result.transactions.map((transaction, index) => index === 0
      ? { ...transaction, billId: bill.id, ...(successor ? { nextBillId: successor.id } : {}) } : transaction),
  };
}

export function transferDemoMoney(state: DemoState, fromId: string, toId: string, amount: number): DemoState {
  const from = state.accounts.find((account) => account.id === fromId);
  const to = state.accounts.find((account) => account.id === toId);
  if (!from || !to || from.id === to.id || !Number.isFinite(amount) || amount <= 0 || from.balance < amount) return state;
  const transaction: DemoTransaction = { id: nextId("tx", state.transactions.map((item) => item.id)), title: "transfer", category: "transfer", amount, kind: "transfer", date: demoLocalDate(), accountId: from.id, toAccountId: to.id };
  return {
    ...state,
    accounts: state.accounts.map((account) => account.id === from.id ? { ...account, balance: account.balance - amount } : account.id === to.id ? { ...account, balance: account.balance + amount } : account),
    transactions: [transaction, ...state.transactions],
  };
}

export function updateDemoGoal(state: DemoState, input: { name: string; target: number }): DemoState {
  if (!input.name.trim() || !Number.isFinite(input.target) || input.target <= 0) return state;
  return { ...state, goal: { ...state.goal, name: input.name.trim(), target: input.target } };
}

export function contributeToDemoGoal(state: DemoState, amount: number, fromId = "daily"): DemoState {
  const source = state.accounts.find((account) => account.id === fromId && account.kind !== "savings");
  const savings = state.accounts.find((account) => account.id === state.goal.accountId && account.kind === "savings");
  if (!source || !savings) return state;
  return transferDemoMoney(state, source.id, savings.id, amount);
}

export function toggleDemoSetting(state: DemoState, setting: "notifications" | "coaching"): DemoState {
  return { ...state, settings: { ...state.settings, [setting]: !state.settings[setting] } };
}
export function setDemoCycleDay(state: DemoState, day: number): DemoState {
  if (!Number.isFinite(day)) return state;
  return { ...state, settings: { ...state.settings, cycleDay: Math.max(1, Math.min(MAX_CYCLE_DAY, Math.floor(day))) } };
}
export function saveDemoCheckIn(state: DemoState, answer: string): DemoState {
  return { ...state, checkIns: [...state.checkIns, answer] };
}
export function saveDemoCoachingChoice(state: DemoState, choice: string): DemoState {
  return { ...state, coachingChoices: [...state.coachingChoices, choice] };
}
