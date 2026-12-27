// Development QA only. Drives a synthetic SQLite ledger through authenticated loopback HTTP.
// Run Expo Web separately with EXPO_PUBLIC_ZIPPP_LOCAL_API=1 and no dotenv/providers.
// This test exclusively owns local fixture port :4328; no API/browser responses are mocked.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "../../../node_modules/playwright/index.mjs";
import { openV11Fixture } from "./v11-local-fixture.mjs";

const REAL_DATE = globalThis.Date;
const web = new URL(process.env.ZIPPP_WEB_URL ?? "http://127.0.0.1:8099/demo");
assert.equal(web.protocol, "http:");
assert.ok(["127.0.0.1", "localhost"].includes(web.hostname), "08-03 QA requires loopback Expo Web");
const port = Number(process.env.ZIPPP_V11_API_PORT ?? 4328);
assert.equal(port, 4328, "08-03 browser fixture exclusively owns port 4328");
const nowISO = process.env.ZIPPP_V11_NOW ?? "2024-03-15";
const now = new REAL_DATE(`${nowISO}T12:00:00.000Z`);
const amountLabel = amount => `Rp${amount.toLocaleString("id-ID")}`;
const rangeId = (start, end) => `period-option-${start}-${end}`;

function freezeServerDate(isoDay) {
  const fixedTime = new REAL_DATE(`${isoDay}T12:00:00.000Z`).getTime();
  globalThis.Date = class FrozenDate extends REAL_DATE {
    constructor(...args) { super(...(args.length ? args : [fixedTime])); }
    static now() { return fixedTime; }
  };
  return () => { globalThis.Date = REAL_DATE; };
}

async function request(url, { method = "GET", headers = {}, body } = {}) {
  const response = await fetch(url, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await response.json();
  assert.equal(response.status, 200, `${method} ${url} returned ${response.status}: ${data.code ?? ""}`);
  return data;
}

const spendable = state => state.accounts.filter(account => account.kind !== "savings").reduce((sum, account) => sum + account.balance, 0);
const savings = state => state.accounts.filter(account => account.kind === "savings").reduce((sum, account) => sum + account.balance, 0);
const includedBills = state => state.bills.filter(bill => !bill.paid && bill.date < "2024-04-01").reduce((sum, bill) => sum + bill.amount, 0);
const spendingTotal = (state, start, end) => state.transactions
  .filter(tx => tx.kind === "expense" && tx.date >= start && tx.date <= end)
  .reduce((sum, tx) => sum + tx.amount, 0);
const accountIdentityAndBalances = state => state.accounts.map(({ id, kind, balance }) => [id, kind, balance]).sort(([a], [b]) => a.localeCompare(b));
const transactionFinancialFields = state => state.transactions.map(({ id, kind, title, category, amount, accountId, toAccountId, date, receiptId, statementKey, billId, nextBillId }) =>
  [id, kind, title, category, amount, accountId, toAccountId, date, receiptId, statementKey, billId, nextBillId]).sort(([a], [b]) => a.localeCompare(b));

async function capture(page, output, name, size) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), size.width, `${name} has no horizontal overflow`);
  if (output) await page.screenshot({ path: join(output, `${name}-${size.width}x${size.height}.png`), animations: "disabled" });
}

async function runWalletQa() {
let restoreDate;
let fixture;
let browser;
try {
  restoreDate = freezeServerDate(nowISO);
  fixture = await openV11Fixture({ port, now });
  restoreDate();
  restoreDate = undefined;

  const session = await request(`${fixture.url}/session`, { method: "POST", body: { identity: "test-a" } });
  assert.equal(session.spaceId, "space-a");
  const headers = { Authorization: `Bearer ${session.token}`, "X-Space-Id": session.spaceId };
  const initial = await request(fixture.url, { headers });
  assert.equal(initial.state.settings.onboardingComplete, true, "authenticated fixture snapshot precedes browser GREEN");
  const accountIds = new Set(initial.state.accounts.map(account => account.id));
  assert.ok(accountIds.has("daily") && accountIds.has("wallet"), `fixture must include stable IDs daily/wallet: ${[...accountIds].join(",")}`);
  assert.equal(spendable(initial.state), 2_840_000);
  assert.equal(savings(initial.state), 350_000);
  assert.equal(includedBills(initial.state), 800_000);
  console.log(`Authenticated fixture snapshot passed: identity=test-a space=${session.spaceId} revision=${initial.revision}; isolated SQLite; spendable=${amountLabel(spendable(initial.state))} savings=${amountLabel(savings(initial.state))} bills=${amountLabel(includedBills(initial.state))}.`);

  let sequence = 0;
  const command = (type, input) => request(fixture.url, {
    method: "POST",
    headers: { ...headers, "Idempotency-Key": `v11w-green-${++sequence}` },
    body: { type, input },
  });
  restoreDate = freezeServerDate(nowISO);
  const dailyExpense = await command("transaction.create", {
    title: "V11W daily wallet expense", amount: 21_000, date: "2024-03-14", accountId: "daily", category: "Other", kind: "expense",
  });
  const walletExpense = await command("transaction.create", {
    title: "V11W e-wallet expense", amount: 32_000, date: "2024-03-13", accountId: "wallet", category: "Other", kind: "expense",
  });
  const previousExpense = await command("transaction.create", {
    title: "V11W previous period expense", amount: 50_000, date: "2024-02-29", accountId: "wallet", category: "Food", kind: "expense",
  });
  const transfer = await command("account.transfer", { fromId: "daily", toId: "wallet", amount: 100_000 });
  restoreDate();
  restoreDate = undefined;
  const ids = { dailyExpense: dailyExpense.entityId, walletExpense: walletExpense.entityId, previousExpense: previousExpense.entityId, transfer: transfer.entityId };
  assert.ok(Object.values(ids).every(Boolean), "all 08-03 fixture commands return entity IDs");
  const seeded = await request(fixture.url, { headers });
  const seededTransactions = seeded.state.transactions.filter(tx => Object.values(ids).includes(tx.id));
  assert.equal(seededTransactions.length, 4, "wallet expenses, previous-period expense, and transfer read back over HTTP/SQLite");
  assert.equal(seededTransactions.find(tx => tx.id === ids.dailyExpense).accountId, "daily");
  assert.equal(seededTransactions.find(tx => tx.id === ids.walletExpense).accountId, "wallet");
  assert.equal(seededTransactions.find(tx => tx.id === ids.previousExpense).date, "2024-02-29");
  assert.equal(seededTransactions.find(tx => tx.id === ids.transfer).kind, "transfer");
  const baseSpendable = spendable(seeded.state);
  const baseSavings = savings(seeded.state);
  const baseForecast = baseSpendable - includedBills(seeded.state);
  assert.equal(baseSpendable, 2_737_000, "expenses decrease aggregate funds; transfer is balance-neutral");
  assert.equal(baseSavings, 350_000);
  assert.equal(includedBills(seeded.state), 800_000);
  console.log(`HTTP/SQLite seed and read-back passed: daily=${ids.dailyExpense}, wallet=${ids.walletExpense}, prior=${ids.previousExpense}, transfer=${ids.transfer}; spendable=${amountLabel(baseSpendable)} savings=${amountLabel(baseSavings)} forecast=${amountLabel(baseForecast)}.`);

  browser = await chromium.launch();
  const size = process.env.ZIPPP_V11_COMPACT === "1" ? { width: 360, height: 715 } : { width: 390, height: 844 };
  const context = await browser.newContext({ viewport: size, timezoneId: "UTC", reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.addInitScript(time => {
    const NativeDate = Date;
    class FrozenDate extends NativeDate {
      constructor(...args) { super(...(args.length ? args : [time])); }
      static now() { return time; }
    }
    window.Date = FrozenDate;
  }, now.getTime());
  const output = process.env.ZIPPP_V11_SCREENSHOTS;
  if (output) await mkdir(output, { recursive: true });
  const unexpectedRequests = new Set();
  const pageErrors = [];
  const fixtureOrigin = new URL(fixture.url).origin;
  const snapshotResponse = () => page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.origin === fixtureOrigin && url.pathname === new URL(fixture.url).pathname && response.request().method() === "GET" && response.status() === 200;
  }, { timeout: 90_000 });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (["data:", "blob:", "file:"].includes(url.protocol) || ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) return route.continue();
    unexpectedRequests.add(route.request().url());
    return route.abort("blockedbyclient");
  });
  page.on("pageerror", error => pageErrors.push(error.message));
  await Promise.all([snapshotResponse(), page.goto(web.href, { waitUntil: "load", timeout: 180_000 })]);
  await page.getByTestId("screen-home").waitFor({ state: "visible", timeout: 90_000 });
  assert.deepEqual([...unexpectedRequests], [], `no non-loopback requests: ${[...unexpectedRequests].join(" | ")}`);

  const readMoney = async () => {
    await page.getByTestId("screen-money").waitFor({ state: "visible" });
    assert.equal(await page.getByTestId("money-wallet-balance").innerText(), amountLabel(baseSpendable));
    assert.equal(await page.getByTestId("money-savings").innerText(), amountLabel(baseSavings));
    const forecast = await page.getByTestId("money-forecast").innerText();
    for (const amount of [baseSpendable, 800_000, baseForecast]) assert.ok(forecast.includes(amountLabel(amount)), `Money forecast retains ${amountLabel(amount)}: ${forecast}`);
    return { wallet: amountLabel(baseSpendable), savings: amountLabel(baseSavings), forecast: amountLabel(baseForecast) };
  };
  const rowsForWallet = state => state.transactions.filter(tx => tx.accountId === state.walletId || tx.toAccountId === state.walletId);
  const assertWalletActivity = async (walletId, expectedName, expectedBalance) => {
    await page.getByTestId("screen-activity").waitFor({ state: "visible" });
    const banner = page.getByTestId("activity-wallet-filter");
    await banner.waitFor({ state: "visible" });
    const bannerText = await banner.innerText();
    assert.ok(bannerText.includes(expectedName), `wallet scope banner identifies ${expectedName}: ${bannerText}`);
    assert.ok(bannerText.includes(amountLabel(expectedBalance)), `wallet scope banner shows its own balance ${amountLabel(expectedBalance)}: ${bannerText}`);
    const list = page.getByTestId("activity-transaction-list");
    const expected = rowsForWallet({ ...seeded.state, walletId });
    const rendered = list.locator('[data-testid^="activity-row-"]');
    assert.equal(await rendered.count(), expected.length, `wallet ${walletId} Activity includes exactly transactions linked to that stable account ID`);
    for (const transaction of expected) await page.getByTestId(`activity-row-${transaction.id}`).waitFor({ state: "visible" });
    const unexpected = seeded.state.transactions.filter(tx => tx.accountId !== walletId && tx.toAccountId !== walletId);
    for (const transaction of unexpected) assert.equal(await page.getByTestId(`activity-row-${transaction.id}`).count(), 0, `wallet ${walletId} excludes unrelated transaction ${transaction.id}`);
    return { bannerText, expected };
  };
  const readState = async () => (await request(fixture.url, { headers })).state;
  const assertStateInvariants = async (before, label) => {
    const current = await readState();
    assert.deepEqual(accountIdentityAndBalances(current), accountIdentityAndBalances(before), `${label}: account IDs, kinds and balances are unchanged`);
    assert.equal(savings(current), baseSavings, `${label}: savings unchanged`);
    assert.equal(spendable(current), baseSpendable, `${label}: spendable unchanged`);
    assert.equal(includedBills(current), 800_000, `${label}: included bills unchanged`);
    assert.equal(spendable(current) - includedBills(current), baseForecast, `${label}: forecast unchanged`);
    return current;
  };

  await page.getByTestId("tab-money").click();
  const initialMoney = await readMoney();
  await capture(page, output, "money-before-wallet", size);
  console.log(`08-02 Money invariant before wallet interaction passed at ${size.width}x${size.height}: ${JSON.stringify(initialMoney)}.`);

  await page.getByTestId("money-wallet-daily").click();
  const dailyActivity = await assertWalletActivity("daily", "Main bank", seeded.state.accounts.find(account => account.id === "daily").balance);
  assert.ok(dailyActivity.expected.some(tx => tx.id === ids.dailyExpense));
  assert.ok(dailyActivity.expected.some(tx => tx.id === ids.transfer));
  assert.equal(await page.getByTestId(`activity-row-${ids.walletExpense}`).count(), 0, "daily wallet excludes the e-wallet expense");
  const outgoingTransfer = await page.getByTestId(`activity-row-${ids.transfer}`).innerText();
  assert.ok(outgoingTransfer.includes("−Rp100.000"), `daily outgoing transfer carries a negative sign: ${outgoingTransfer}`);
  await capture(page, output, "wallet-daily-activity", size);
  console.log(`First wallet GREEN passed at ${size.width}x${size.height}: money-wallet-daily → screen-activity; stable-ID rows, own balance, excluded unrelated expense, and outgoing −Rp100,000 transfer verified.`);

  await page.getByTestId("activity-wallet-clear").click();
  assert.equal(await page.getByTestId("activity-wallet-filter").count(), 0, "wallet Clear removes scope in place");
  const allRows = page.getByTestId("activity-transaction-list").locator('[data-testid^="activity-row-"]');
  assert.equal(await allRows.count(), seeded.state.transactions.length, "unscoped Activity restores every fixture transaction once");
  assert.equal(await page.getByTestId(`activity-row-${ids.transfer}`).count(), 1, "global Activity shows the transfer exactly once");
  const globalTransfer = await page.getByTestId(`activity-row-${ids.transfer}`).innerText();
  assert.ok(globalTransfer.includes("Rp100.000") && !globalTransfer.includes("−Rp100.000") && !globalTransfer.includes("+Rp100.000"), `global transfer is neutral: ${globalTransfer}`);
  await page.getByTestId("tab-money").click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  await page.getByTestId("money-wallet-wallet").click();
  const walletActivity = await assertWalletActivity("wallet", "E-wallet", seeded.state.accounts.find(account => account.id === "wallet").balance);
  assert.ok(walletActivity.expected.some(tx => tx.id === ids.walletExpense));
  assert.ok(walletActivity.expected.some(tx => tx.id === ids.transfer));
  assert.equal(await page.getByTestId(`activity-row-${ids.dailyExpense}`).count(), 0, "e-wallet Activity excludes daily-only expense");
  const incomingTransfer = await page.getByTestId(`activity-row-${ids.transfer}`).innerText();
  assert.ok(incomingTransfer.includes("+Rp100.000"), `wallet incoming transfer carries a positive sign: ${incomingTransfer}`);
  await capture(page, output, "wallet-ewallet-activity", size);
  if (process.env.ZIPPP_V11_SCOPE_ONLY === "1") {
    assert.deepEqual(pageErrors, [], `no browser runtime errors: ${pageErrors.join(" | ")}`);
    assert.deepEqual([...unexpectedRequests], [], `no non-loopback requests: ${[...unexpectedRequests].join(" | ")}`);
    console.log(`Wallet-scope-only GREEN passed at ${size.width}x${size.height}; full rename/date/regression path not requested in this run.`);
    return;
  }
  const preRenameState = await readState();
  await page.getByTestId("wallet-rename-open").click();
  await page.getByTestId("wallet-rename-screen").waitFor({ state: "visible" });
  const renameInput = page.getByTestId("wallet-rename-name");
  await renameInput.fill("Renamed e-wallet");
  await page.getByTestId("wallet-rename-save").click();
  await page.getByTestId("screen-activity").waitFor({ state: "visible" });
  assert.ok((await page.getByTestId("activity-wallet-filter").innerText()).includes("Renamed e-wallet"), "rename updates the selected wallet label");
  const renamedState = await readState();
  const oldWallet = preRenameState.accounts.find(account => account.id === "wallet");
  const renamedWallet = renamedState.accounts.find(account => account.id === "wallet");
  assert.deepEqual(renamedWallet, { ...oldWallet, name: "Renamed e-wallet" }, "rename changes only the name and preserves stable wallet ID");
  assert.deepEqual(accountIdentityAndBalances(renamedState), accountIdentityAndBalances(preRenameState), "rename preserves all account IDs, kinds and balances");
  assert.deepEqual(transactionFinancialFields(renamedState), transactionFinancialFields(preRenameState), "rename does not mutate any ledger record");
  await page.reload({ waitUntil: "load" });
  await page.getByTestId("screen-home").waitFor({ state: "visible", timeout: 90_000 });
  await page.getByTestId("tab-money").click();
  await page.getByTestId("money-wallet-wallet").waitFor({ state: "visible" });
  assert.ok((await page.getByTestId("money-wallet-wallet").innerText()).includes("Renamed e-wallet"), "renamed label persists after browser reload at the same stable wallet ID");
  await page.getByTestId("money-wallet-wallet").click();
  await page.getByTestId("activity-wallet-filter").waitFor({ state: "visible" });
  assert.ok((await page.getByTestId("activity-wallet-filter").innerText()).includes("Renamed e-wallet"));
  await assertStateInvariants(renamedState, "wallet rename + reload");
  await capture(page, output, "wallet-renamed-after-reload", size);
  console.log("Wallet rename GREEN: account.rename persisted through real local HTTP/SQLite and browser reload; ID/kind/balance and transaction financial fields were unchanged.");

  await page.getByTestId("tab-money").click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  await readMoney();
  await page.getByTestId("money-period-picker").click();
  await page.getByTestId("screen-spending-period").waitFor({ state: "visible" });
  await page.getByTestId("period-mode-cycle").click();
  await page.getByTestId(rangeId("2024-02-01", "2024-02-29")).click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  const beforeCorrection = await readState();
  const targetBefore = beforeCorrection.transactions.find(tx => tx.id === ids.previousExpense);
  assert.ok(targetBefore && targetBefore.kind === "expense" && targetBefore.date === "2024-02-29", "date target is a standalone prior-period manual expense");
  assert.equal(targetBefore.receiptId, undefined);
  assert.equal(targetBefore.statementKey, undefined);
  assert.equal(targetBefore.billId, undefined);
  assert.equal(targetBefore.nextBillId, undefined);
  const currentBefore = spendingTotal(beforeCorrection, "2024-03-01", "2024-03-31");
  const previousBefore = spendingTotal(beforeCorrection, "2024-02-01", "2024-02-29");
  assert.equal(previousBefore, spendingTotal(seeded.state, "2024-02-01", "2024-02-29"));
  assert.equal(await page.getByTestId("money-recorded-spending-amount").innerText(), amountLabel(previousBefore));

  await page.getByTestId("money-recorded-spending").click();
  await page.getByTestId("screen-activity").waitFor({ state: "visible" });
  await page.getByTestId("activity-period-banner").waitFor({ state: "visible" });
  assert.equal(await page.getByTestId("activity-wallet-filter").count(), 0, "spending drilldown is not wallet scoped");
  await page.getByTestId(`transaction-${ids.previousExpense}`).waitFor({ state: "visible" });
  await page.getByTestId("tab-money").click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  assert.ok((await page.getByTestId("money-recorded-spending-range").innerText()).includes("1 Feb 2024"), "Money retains the selected previous cycle");
  assert.equal(await page.getByTestId("money-recorded-spending-amount").innerText(), amountLabel(previousBefore));
  await page.getByTestId("money-wallet-wallet").click();
  await page.getByTestId("screen-activity").waitFor({ state: "visible" });
  await page.getByTestId("activity-wallet-filter").waitFor({ state: "visible" });
  assert.equal(await page.getByTestId("activity-period-banner").count(), 0, "wallet entry clears stale Activity period scope");
  assert.ok((await page.getByTestId("activity-wallet-filter").innerText()).includes("Renamed e-wallet"));
  await page.getByTestId("tab-money").click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  assert.ok((await page.getByTestId("money-recorded-spending-range").innerText()).includes("1 Feb 2024"), "wallet entry does not change the Money-selected period");
  assert.equal(await page.getByTestId("money-recorded-spending-amount").innerText(), amountLabel(previousBefore));
  await capture(page, output, "wallet-filter-does-not-change-money-period", size);
  await page.getByTestId("money-recorded-spending").click();
  await page.getByTestId("screen-activity").waitFor({ state: "visible" });
  await page.getByTestId("activity-period-banner").waitFor({ state: "visible" });
  await page.getByTestId(`transaction-${ids.previousExpense}`).waitFor({ state: "visible"});
  await page.getByTestId(`transaction-${ids.previousExpense}`).click();
  await page.getByTestId("screen-transaction").waitFor({ state: "visible" });
  await page.getByTestId("transaction-edit-date").click();
  await page.getByTestId("transaction-date-screen").waitFor({ state: "visible" });
  const dateInput = page.getByTestId("transaction-date-input");
  await dateInput.fill("2024-03-02");
  await page.getByTestId("transaction-date-save").click();
  await page.getByTestId("screen-transaction").waitFor({ state: "visible" });
  const afterCorrection = await readState();
  const corrected = afterCorrection.transactions.find(tx => tx.id === ids.previousExpense);
  assert.equal(corrected.date, "2024-03-02", "date-only correction persists and keeps strict local date");
  assert.equal(corrected.id, targetBefore.id);
  assert.equal(corrected.kind, targetBefore.kind);
  assert.equal(corrected.title, targetBefore.title);
  assert.equal(corrected.category, targetBefore.category);
  assert.equal(corrected.amount, targetBefore.amount);
  assert.equal(corrected.accountId, targetBefore.accountId);
  assert.equal(corrected.version, (targetBefore.version ?? 0) + 1, "date-only correction advances optimistic version");
  assert.deepEqual(accountIdentityAndBalances(afterCorrection), accountIdentityAndBalances(beforeCorrection), "date-only correction leaves every wallet balance unchanged");
  const currentAfter = spendingTotal(afterCorrection, "2024-03-01", "2024-03-31");
  const previousAfter = spendingTotal(afterCorrection, "2024-02-01", "2024-02-29");
  assert.equal(currentAfter, currentBefore + targetBefore.amount, "current period gains the corrected expense");
  assert.equal(previousAfter, previousBefore - targetBefore.amount, "previous period loses the corrected expense");
  assert.equal(spendable(afterCorrection) - includedBills(afterCorrection), baseForecast, "forecast is unchanged after date-only correction");
  await page.getByTestId("back").click();
  await page.getByTestId("screen-activity").waitFor({ state: "visible" });
  assert.equal(await page.getByTestId(`transaction-${ids.previousExpense}`).count(), 0, "corrected expense leaves the previous-period Activity list");
  await page.reload({ waitUntil: "load" });
  await page.getByTestId("screen-home").waitFor({ state: "visible", timeout: 90_000 });
  await page.getByTestId("tab-money").click();
  await readMoney();
  const currentAmount = await page.getByTestId("money-recorded-spending-amount").innerText();
  assert.equal(currentAmount, amountLabel(currentAfter), "current recorded spending includes date-corrected transaction after reload");
  await page.getByTestId("money-period-picker").click();
  await page.getByTestId("screen-spending-period").waitFor({ state: "visible" });
  await page.getByTestId(rangeId("2024-02-01", "2024-02-29")).click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  assert.equal(await page.getByTestId("money-recorded-spending-amount").innerText(), amountLabel(previousAfter), "previous-period total reflects the moved expense after reload");
  await capture(page, output, "wallet-date-previous-period-after-reload", size);
  await page.getByTestId("money-period-picker").click();
  await page.getByTestId("screen-spending-period").waitFor({ state: "visible" });
  await page.getByTestId(rangeId("2024-03-01", "2024-03-31")).click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  assert.equal(await page.getByTestId("money-recorded-spending-amount").innerText(), amountLabel(currentAfter));
  assert.deepEqual(await readState(), afterCorrection, "date correction persists unchanged in SQLite after browser reload");
  await readMoney();
  await capture(page, output, "wallet-date-current-period-after-reload", size);
  console.log(`Date correction GREEN: same eligible expense ${targetBefore.id} moved ${targetBefore.date} → 2024-03-02; previous ${amountLabel(previousBefore)} → ${amountLabel(previousAfter)}, current ${amountLabel(currentBefore)} → ${amountLabel(currentAfter)}; all wallet/savings/forecast balances unchanged and SQLite read-back stable.`);

  await page.getByTestId("tab-activity").click();
  await page.getByTestId("screen-activity").waitFor({ state: "visible" });
  if (await page.getByTestId("activity-period-clear").count()) await page.getByTestId("activity-period-clear").click();
  if (await page.getByTestId("activity-wallet-clear").count()) await page.getByTestId("activity-wallet-clear").click();
  await page.getByRole("button", { name: "All", exact: true }).click();
  const globalRows = page.getByTestId("activity-transaction-list").locator('[data-testid^="activity-row-"]');
  assert.equal(await globalRows.count(), afterCorrection.transactions.length, "ordinary Activity renders each transaction once after date edit/reload");
  assert.equal(await page.getByTestId(`activity-row-${ids.transfer}`).count(), 1, "ordinary Activity still includes one transfer after date correction");
  assert.deepEqual(pageErrors, [], `no browser runtime errors: ${pageErrors.join(" | ")}`);
  assert.deepEqual([...unexpectedRequests], [], `no non-loopback requests: ${[...unexpectedRequests].join(" | ")}`);
  console.log(`08-03 wallet/date GREEN passed at ${size.width}x${size.height} with authenticated HTTP/SQLite; all scope, direction, rename/date persistence, period totals, wallet/savings/forecast invariants passed.`);
} finally {
  restoreDate?.();
  await browser?.close().catch(() => {});
  await fixture?.close().catch(() => {});
}
}

await runWalletQa();
