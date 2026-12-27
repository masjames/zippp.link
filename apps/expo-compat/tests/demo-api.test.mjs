import assert from "node:assert/strict";
import test from "node:test";
import {
  addDemoAccount, addDemoBill, addDemoTransaction, approveDemoReceipt, captureDemoPhoto, captureDemoReceipt,
  applyDemoCashAdjustment, contributeToDemoGoal, createDemoState, demoLocalDate, demoTransactionsInPeriod, discardDemoReceipt, editDemoBill, editDemoReceipt, editDemoTransaction, editDemoTransactionDate, payDemoBill,
  MOCK_DEMO_RECEIPT_AMOUNT, mockScanDemoReceipt, resetDemoState, reverseDemoTransaction, saveDemoCheckIn, saveDemoCoachingChoice, saveDemoReceiptDraft,
  setDemoCycleDay, toggleDemoSetting, transferDemoMoney, updateDemoGoal,
} from "../src/demo-api.ts";

test("dashboard periods include only valid local dates through today", () => {
  const now = new Date(2026, 10, 18, 12);
  const sample = createDemoState().transactions[0];
  const transactions = ["Today", "Yesterday", "2026-11-16", "2026-11-15", "2026-10-25", "2026-11-19", "2026-02-30", ""].map((date, index) => ({ ...sample, id: String(index), date }));
  assert.deepEqual(demoTransactionsInPeriod(transactions, "today", 25, now).map((item) => item.id), ["0"]);
  assert.deepEqual(demoTransactionsInPeriod(transactions, "week", 25, now).map((item) => item.id), ["0", "1", "2"]);
  assert.deepEqual(demoTransactionsInPeriod(transactions, "cycle", 25, now).map((item) => item.id), ["0", "1", "2", "3", "4"]);
});

test("demo defaults match the HTML dashboard fixture at its reference date", () => {
  const now = new Date(2026, 10, 18, 12);
  const state = createDemoState(now);
  assert.deepEqual(state.accounts.map(({ name, kind, balance }) => [name, kind, balance]), [
    ["Main bank", "bank", 3800000],
    ["E-wallet", "wallet", 350000],
    ["Cash", "cash", 100000],
    ["Savings bank", "savings", 850000],
  ]);
  const expenses = state.transactions.filter((item) => item.kind === "expense");
  assert.equal(demoTransactionsInPeriod(expenses, "today", 1, now).reduce((sum, item) => sum + item.amount, 0), 74000);
  assert.equal(demoTransactionsInPeriod(expenses, "week", 1, now).reduce((sum, item) => sum + item.amount, 0), 289000);
  assert.equal(state.receipts.length, 0);
  assert.equal(state.bills.length, 2);
});

test("new local entries keep their calendar date as time advances", () => {
  const now = new Date();
  const state = addDemoTransaction(createDemoState(), { title: "Sample", category: "Food", amount: 100, kind: "expense", accountId: "daily" });
  const transaction = state.transactions[0];
  assert.equal(transaction.date, demoLocalDate(now));
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12);
  assert.equal(demoTransactionsInPeriod([transaction], "today", 1, tomorrow).length, 0);
});

test("manual entries preserve the chosen date and optional category", () => {
  const initial = createDemoState();
  const entry = { title: "Sample", category: "", amount: 100, kind: "expense", accountId: "daily", date: "2026-11-01" };
  const saved = addDemoTransaction(initial, entry);
  assert.equal(saved.transactions[0].date, "2026-11-01");
  assert.equal(saved.transactions[0].category, "");
  assert.equal(addDemoTransaction(initial, { ...entry, date: "2026-02-30" }), initial);
});

test("accounts, expenses, income, edits and reversals balance correctly", () => {
  const initial = createDemoState();
  const withAccount = addDemoAccount(initial, { name: "Travel cash", kind: "cash", balance: 200000 });
  assert.equal(withAccount.accounts.length, initial.accounts.length + 1);
  const afterExpense = addDemoTransaction(withAccount, { title: "Sample", category: "Food", amount: 25000, kind: "expense", accountId: "daily" });
  assert.equal(afterExpense.accounts[0].balance, initial.accounts[0].balance - 25000);
  const afterIncome = addDemoTransaction(afterExpense, { title: "Sample pay", category: "Income", amount: 40000, kind: "income", accountId: "daily" });
  assert.equal(afterIncome.accounts[0].balance, initial.accounts[0].balance + 15000);
  const edited = editDemoTransaction(afterIncome, "tx-1", { title: "Updated groceries", category: "Food", amount: 100000, accountId: "cash" });
  assert.equal(edited.accounts.find((account) => account.id === "wallet").balance, afterIncome.accounts.find((account) => account.id === "wallet").balance + 42000);
  assert.equal(edited.accounts.find((account) => account.id === "cash").balance, afterIncome.accounts.find((account) => account.id === "cash").balance - 100000);
  assert.equal(edited.transactions[0].title, "Sample pay");
  const reversed = reverseDemoTransaction(edited, "tx-1");
  assert.equal(reversed.accounts.find((account) => account.id === "cash").balance, edited.accounts.find((account) => account.id === "cash").balance + 100000);
  assert.equal(reversed.transactions.some((item) => item.id === "tx-1"), false);
  assert.equal(initial.transactions.length, 7);
  const afterRemovingOldest = reverseDemoTransaction(initial, "tx-1");
  const afterAddingAgain = addDemoTransaction(afterRemovingOldest, { title: "New sample", category: "Food", amount: 10000, kind: "expense", accountId: "daily" });
  assert.equal(new Set(afterAddingAgain.transactions.map((item) => item.id)).size, afterAddingAgain.transactions.length);
});

test("date correction changes only an eligible expense date and never touches balances", () => {
  const initial = createDemoState();
  const current = initial.transactions.find((transaction) => transaction.id === "tx-1");
  const changed = editDemoTransactionDate(initial, current.id, "2024-02-29");
  const corrected = changed.transactions.find((transaction) => transaction.id === current.id);
  assert.equal(corrected.date, "2024-02-29");
  const { date, version, ...unchangedFields } = corrected;
  const { date: originalDate, ...originalFields } = current;
  assert.notEqual(date, originalDate);
  assert.deepEqual(unchangedFields, originalFields);
  assert.equal(version, 1);
  assert.equal(changed.accounts, initial.accounts);
  assert.equal(editDemoTransactionDate(initial, current.id, "2024-02-30"), initial);
  for (const linked of [
    { receiptId: "receipt" }, { statementKey: "statement" }, { billId: "bill" }, { nextBillId: "next" },
  ]) {
    const state = { ...initial, transactions: [{ ...current, ...linked }] };
    assert.equal(editDemoTransactionDate(state, current.id, "2024-03-01"), state);
  }
  const income = { ...current, kind: "income" };
  const incomeState = { ...initial, transactions: [income] };
  assert.equal(editDemoTransactionDate(incomeState, current.id, "2024-03-01"), incomeState);
});

test("neutral cash adjustment remains separate from transactions and reads legacy JSON without history", () => {
  const current = createDemoState();
  const { cashAdjustments: _legacy, ...legacyState } = current;
  const event = { id: "adjustment-1", accountId: "cash", expectedBalance: 100000,
    countedBalance: 125000, delta: 25000, createdAt: "2026-12-07T12:00:00.000Z" };
  const updated = applyDemoCashAdjustment(legacyState, event);
  assert.deepEqual(updated.cashAdjustments, [event]);
  assert.equal(updated.accounts.find((account) => account.id === "cash").balance, 125000);
  assert.equal(updated.transactions, legacyState.transactions);
  assert.deepEqual(updated.transactions, legacyState.transactions);
  assert.equal(applyDemoCashAdjustment(updated, { ...event, id: "zero", expectedBalance: 125000, countedBalance: 125000, delta: 0 }), updated);
  assert.equal(applyDemoCashAdjustment(updated, { ...event, id: "stale", expectedBalance: 100000 }), updated);
  const bankEvent = { ...event, id: "bank", accountId: "daily" };
  assert.equal(applyDemoCashAdjustment(updated, bankEvent), updated);
});

test("captured receipt is editable and pending until approval adds its expense", () => {
  const captured = captureDemoReceipt(createDemoState(), { title: "Sample market", amount: 72500, date: "Today", accountId: "daily" });
  const receipt = captured.receipts[0];
  assert.equal(receipt.status, "pending");
  assert.equal(captured.transactions.length, createDemoState().transactions.length);
  const edited = editDemoReceipt(captured, receipt.id, { title: "Market corrected", amount: 70000, date: "2026-11-24", accountId: "cash" });
  assert.equal(edited.receipts[0].amount, 70000);
  assert.equal(edited.transactions.length, createDemoState().transactions.length);
  const approved = approveDemoReceipt(edited, receipt.id);
  assert.equal(approved.receipts[0].status, "approved");
  assert.equal(approved.transactions.length, createDemoState().transactions.length + 1);
  assert.equal(approved.transactions[0].date, "2026-11-24");
  assert.equal(approved.accounts.find((account) => account.id === "cash").balance, edited.accounts.find((account) => account.id === "cash").balance - 70000);
  assert.equal(approveDemoReceipt(approved, receipt.id), approved);
});

test("local mock scan is labeled, pending, and changes balances only after approval", () => {
  const initial = createDemoState();
  const originalBalance = initial.accounts.find((account) => account.id === "daily").balance;
  const scanned = mockScanDemoReceipt(initial, {
    title: "Sample market",
    amount: MOCK_DEMO_RECEIPT_AMOUNT,
    date: demoLocalDate(),
    accountId: "daily",
  });
  const receipt = scanned.receipts[0];

  assert.equal(receipt.source, "mock");
  assert.equal(receipt.status, "pending");
  assert.equal(scanned.transactions.length, initial.transactions.length);
  assert.equal(scanned.accounts.find((account) => account.id === "daily").balance, originalBalance);

  const approved = approveDemoReceipt(scanned, receipt.id);
  assert.equal(approved.receipts[0].status, "approved");
  assert.equal(approved.transactions.length, initial.transactions.length + 1);
  assert.equal(approved.accounts.find((account) => account.id === "daily").balance, originalBalance - MOCK_DEMO_RECEIPT_AMOUNT);
});

test("discarding a pending receipt leaves balances and transactions untouched", () => {
  const initial = createDemoState();
  const pending = captureDemoReceipt(initial, { title: "Sample market", amount: 72500, date: "Today", accountId: "daily" });
  const discarded = discardDemoReceipt(pending, pending.receipts[0].id);
  assert.equal(discarded.receipts.length, 0);
  assert.deepEqual(discarded.transactions, initial.transactions);
  assert.deepEqual(discarded.accounts, initial.accounts);
  assert.equal(discardDemoReceipt(discarded, pending.receipts[0].id), discarded);
});

test("photo drafts have no extracted values and cannot be approved until completed", () => {
  const initial = createDemoState();
  const captured = captureDemoPhoto(initial, "file:///sample.jpg", "daily");
  const receipt = captured.receipts[0];
  assert.equal(receipt.title, "");
  assert.equal(receipt.date, "");
  assert.equal(receipt.amount, 0);
  assert.equal(approveDemoReceipt(captured, receipt.id), captured);
  assert.deepEqual(captured.accounts, initial.accounts);
  assert.equal(editDemoReceipt(captured, receipt.id, { title: "Market", amount: 1000, date: "2026-02-30", accountId: "daily" }), captured);
  const edited = editDemoReceipt(captured, receipt.id, { title: "Market", amount: 1000, date: "2026-11-17", accountId: "daily" });
  assert.equal(approveDemoReceipt(edited, receipt.id).transactions[0].amount, 1000);
});

test("partial receipt review can be saved without affecting balances", () => {
  const initial = captureDemoPhoto(createDemoState(), "file:///sample.jpg", "daily");
  const id = initial.receipts[0].id;
  const saved = saveDemoReceiptDraft(initial, id, { title: "Sample shop", amount: 0, date: "", accountId: "cash" });
  assert.equal(saved.receipts[0].title, "Sample shop");
  assert.equal(saved.receipts[0].amount, 0);
  assert.equal(saved.receipts[0].photoUri, "file:///sample.jpg");
  assert.deepEqual(saved.accounts, initial.accounts);
  assert.deepEqual(saved.transactions, initial.transactions);
  assert.equal(approveDemoReceipt(saved, id), saved);
});

test("changing the date of a recurring bill resets the day used for the next month", () => {
  const initial = createDemoState();
  const input = { title: "Monthly bill", amount: 2000, date: "2027-01-31", recurring: true, reminder: false };
  const withBill = addDemoBill(initial, input);
  const paid = payDemoBill(withBill, withBill.bills[0].id, "daily");
  const february = paid.bills.find((bill) => bill.id === paid.transactions[0].nextBillId);
  assert.equal(february.date, "2027-02-28");
  const edited = editDemoBill(paid, february.id, { ...input, date: "2027-02-27" });
  assert.equal(edited.transactions, paid.transactions);
  assert.equal(edited.accounts, paid.accounts);
  const paidFebruary = payDemoBill(edited, february.id, "daily");
  assert.equal(paidFebruary.bills.find((bill) => bill.id === paidFebruary.transactions[0].nextBillId).date, "2027-03-27");
  const reopened = reverseDemoTransaction(edited, paid.transactions[0].id);
  assert.equal(reopened.bills.find((bill) => bill.id === february.id).date, "2027-02-27");
  assert.equal(reopened.bills.find((bill) => bill.id === withBill.bills[0].id).recurring, false);
  assert.deepEqual(reopened.accounts, initial.accounts);
  assert.equal(payDemoBill(reopened, withBill.bills[0].id, "daily").bills.length, reopened.bills.length);
});

test("bills only become expenses after explicit payment; savings and account transfers stay internal", () => {
  const initial = createDemoState();
  const withBill = addDemoBill(initial, { title: "Water", amount: 120000, date: "Dec 02", recurring: false, reminder: true });
  assert.equal(withBill.bills[0].paid, false);
  assert.equal(withBill.transactions.length, initial.transactions.length);
  const paid = payDemoBill(withBill, withBill.bills[0].id, "daily");
  assert.equal(paid.bills[0].paid, true);
  assert.equal(paid.transactions.length, initial.transactions.length + 1);
  assert.equal(paid.accounts[0].balance, initial.accounts[0].balance - 120000);
  assert.equal(payDemoBill(paid, withBill.bills[0].id, "daily"), paid);
  const undonePayment = reverseDemoTransaction(paid, paid.transactions[0].id);
  assert.equal(undonePayment.bills[0].paid, false);
  assert.equal(undonePayment.accounts[0].balance, withBill.accounts[0].balance);
  assert.equal(payDemoBill(undonePayment, withBill.bills[0].id, "daily").bills[0].paid, true);
  const transferred = transferDemoMoney(paid, "daily", "cash", 50000);
  assert.equal(transferred.accounts[0].balance, paid.accounts[0].balance - 50000);
  assert.equal(transferred.accounts.find((account) => account.id === "cash").balance, paid.accounts.find((account) => account.id === "cash").balance + 50000);
  assert.equal(transferred.transactions.length, paid.transactions.length + 1);
  assert.equal(transferred.transactions[0].kind, "transfer");
  const reversed = reverseDemoTransaction(transferred, transferred.transactions[0].id);
  assert.equal(reversed.accounts[0].balance, paid.accounts[0].balance);
  assert.equal(reversed.accounts.find((account) => account.id === "cash").balance, paid.accounts.find((account) => account.id === "cash").balance);
  const withGoal = contributeToDemoGoal(transferred, 25000);
  assert.equal(withGoal.goal.accountId, "savings");
  assert.equal(withGoal.accounts[0].balance, transferred.accounts[0].balance - 25000);
  assert.equal(withGoal.accounts.find((account) => account.id === "savings").balance, transferred.accounts.find((account) => account.id === "savings").balance + 25000);
  assert.equal(withGoal.transactions.length, transferred.transactions.length + 1);
  assert.equal(withGoal.transactions[0].kind, "transfer");
  const reversedGoal = reverseDemoTransaction(withGoal, withGoal.transactions[0].id);
  assert.equal(reversedGoal.accounts.find((account) => account.id === "savings").balance, transferred.accounts.find((account) => account.id === "savings").balance);
});

test("goal, cycle, settings, coaching and check-ins update demo state", () => {
  const initial = createDemoState();
  const goal = updateDemoGoal(initial, { name: "New goal", target: 4000000 });
  assert.deepEqual(goal.goal, { name: "New goal", target: 4000000, accountId: "savings" });
  const withCycle = setDemoCycleDay(goal, 18);
  const withSettings = toggleDemoSetting(withCycle, "notifications");
  assert.equal(withSettings.settings.notifications, true);
  const withCoachingSetting = toggleDemoSetting(withSettings, "coaching");
  const withChoice = saveDemoCoachingChoice(withCoachingSetting, "helpful");
  const checkedIn = saveDemoCheckIn(withChoice, "steady");
  assert.deepEqual(checkedIn.coachingChoices, ["helpful"]);
  assert.deepEqual(checkedIn.checkIns, ["steady"]);
  assert.deepEqual(initial.checkIns, []);
});

test("reset returns new in-memory defaults without retaining prior changes", () => {
  const changed = addDemoBill(captureDemoReceipt(createDemoState(), { title: "Receipt", amount: 100, date: "Today", accountId: "daily" }), { title: "Bill", amount: 200, date: "Today", recurring: false, reminder: false });
  const reset = resetDemoState();
  assert.equal(reset.bills.length, 2);
  assert.equal(reset.receipts.length, 0);
  assert.equal(reset.transactions.length, 7);
  assert.notEqual(reset.accounts, changed.accounts);
});
