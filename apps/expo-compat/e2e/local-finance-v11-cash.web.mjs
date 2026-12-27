// Development QA only. Uses authenticated synthetic loopback HTTP/SQLite and real Expo Web.
// GREEN is the default after the intentional RED handoff; set ZIPPP_V11_CASH_MODE=red only to replay the preserved RED (do not rerun it).
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "../../../node_modules/playwright/index.mjs";
import { openV11Fixture } from "./v11-local-fixture.mjs";

const REAL_DATE = globalThis.Date;
const web = new URL(process.env.ZIPPP_WEB_URL ?? "http://127.0.0.1:8099/demo");
assert.equal(web.protocol, "http:");
assert.ok(["127.0.0.1", "localhost"].includes(web.hostname), "08-04 QA requires loopback Expo Web");
const port = Number(process.env.ZIPPP_V11_API_PORT ?? 4328);
assert.equal(port, 4328, "08-04 browser fixture exclusively owns port 4328");
const nowISO = process.env.ZIPPP_V11_NOW ?? "2024-03-15";
const now = new REAL_DATE(`${nowISO}T12:00:00.000Z`);
const amountLabel = amount => `Rp${amount.toLocaleString("id-ID")}`;

function freezeServerDate(isoDay) {
  const time = new REAL_DATE(`${isoDay}T12:00:00.000Z`).getTime();
  globalThis.Date = class FrozenDate extends REAL_DATE {
    constructor(...args) { super(...(args.length ? args : [time])); }
    static now() { return time; }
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
const marchSpending = state => state.transactions
  .filter(tx => tx.kind === "expense" && tx.date >= "2024-03-01" && tx.date <= "2024-03-31")
  .reduce((sum, tx) => sum + tx.amount, 0);
const transactionFields = state => state.transactions.map(({ id, kind, title, category, amount, accountId, toAccountId, date, receiptId, statementKey, billId, nextBillId }) =>
  [id, kind, title, category, amount, accountId, toAccountId, date, receiptId, statementKey, billId, nextBillId]).sort(([a], [b]) => a.localeCompare(b));

async function runCashRed() {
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
    assert.equal(initial.state.settings.onboardingComplete, true, "authenticated snapshot must precede the UI RED");
    const cashAccount = initial.state.accounts.find(account => account.id === "cash" && account.kind === "cash");
    assert.ok(cashAccount, "snapshot must contain the Cash account");
    const initialSpendable = spendable(initial.state);
    const initialSavings = savings(initial.state);
    assert.equal(initialSpendable, 2_840_000);
    assert.equal(initialSavings, 350_000);
    console.log(`Authenticated actual fixture snapshot passed before RED: identity=test-a space=${session.spaceId} revision=${initial.revision}; Cash id=${cashAccount.id} name=${cashAccount.name} balance=${amountLabel(cashAccount.balance)}; spendable=${amountLabel(initialSpendable)} savings=${amountLabel(initialSavings)}.`);

    const created = await request(fixture.url, {
      method: "POST",
      headers: { ...headers, "Idempotency-Key": "v11c-ui-red-cash-history-001" },
      body: { type: "transaction.create", input: {
        title: "V11C Cash history fixture", amount: 12_000, date: "2024-03-12",
        accountId: cashAccount.id, category: "Other", kind: "expense",
      } },
    });
    assert.ok(created.entityId, "Cash history fixture expense must persist through authenticated HTTP");
    const seeded = await request(fixture.url, { headers });
    const cash = seeded.state.accounts.find(account => account.id === cashAccount.id);
    const history = seeded.state.transactions.filter(tx => tx.accountId === cashAccount.id || tx.toAccountId === cashAccount.id);
    const fixtureRow = seeded.state.transactions.find(tx => tx.id === created.entityId);
    assert.equal(fixtureRow?.title, "V11C Cash history fixture");
    assert.equal(fixtureRow?.kind, "expense");
    assert.ok(history.some(tx => tx.id === created.entityId), "post-command snapshot contains the seeded Cash history row");
    assert.equal(cash.balance, cashAccount.balance - 12_000);
    const currentSpendable = spendable(seeded.state);
    const currentSavings = savings(seeded.state);
    assert.equal(currentSpendable, initialSpendable - 12_000);
    assert.equal(currentSavings, initialSavings);
    console.log(`Authenticated HTTP/SQLite Cash history read-back passed: transaction=${created.entityId}; Cash=${amountLabel(cash.balance)}; Cash history rows=${history.length}; spendable=${amountLabel(currentSpendable)}.`);

    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, timezoneId: "UTC", reducedMotion: "reduce" });
    await page.addInitScript(time => {
      const NativeDate = Date;
      class FrozenDate extends NativeDate {
        constructor(...args) { super(...(args.length ? args : [time])); }
        static now() { return time; }
      }
      window.Date = FrozenDate;
    }, now.getTime());
    const pageErrors = [];
    const nonLoopback = new Set();
    const fixtureOrigin = new URL(fixture.url).origin;
    const snapshot = () => page.waitForResponse(response => {
      const url = new URL(response.url());
      return url.origin === fixtureOrigin && url.pathname === new URL(fixture.url).pathname && response.request().method() === "GET" && response.status() === 200;
    }, { timeout: 90_000 });
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (["data:", "blob:", "file:"].includes(url.protocol) || ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) return route.continue();
      nonLoopback.add(route.request().url());
      return route.abort("blockedbyclient");
    });
    page.on("pageerror", error => pageErrors.push(error.message));
    await Promise.all([snapshot(), page.goto(web.href, { waitUntil: "load", timeout: 180_000 })]);
    await page.getByTestId("screen-home").waitFor({ state: "visible", timeout: 90_000 });
    await page.getByTestId("tab-money").click();
    await page.getByTestId("screen-money").waitFor({ state: "visible" });
    assert.equal(await page.getByTestId("money-wallet-balance").innerText(), amountLabel(currentSpendable));
    await page.getByTestId("money-wallet-cash").click();
    await page.getByTestId("screen-activity").waitFor({ state: "visible" });
    await page.getByTestId("activity-wallet-filter").waitFor({ state: "visible" });
    const banner = await page.getByTestId("activity-wallet-filter").innerText();
    assert.ok(banner.includes("Cash"), `Cash history scope is visible: ${banner}`);
    await page.getByTestId(`activity-row-${created.entityId}`).waitFor({ state: "visible" });
    const row = await page.getByTestId(`activity-row-${created.entityId}`).innerText();
    assert.ok(row.includes("V11C Cash history fixture") && row.includes("−Rp12.000"), `actual Cash history row is visible: ${row}`);
    assert.deepEqual([...nonLoopback], [], `no non-loopback browser requests: ${[...nonLoopback].join(" | ")}`);
    console.log(`Browser authenticated local snapshot and Cash history passed: money-wallet-cash → screen-activity; activity-wallet-filter identifies Cash; seeded activity-row-${created.entityId} is visible.`);

    const missingSelector = "cash-adjust-open";
    const accessibleAction = page.getByRole("button", { name: "Adjust cash balance", exact: true });
    const selectorCount = await page.getByTestId(missingSelector).count();
    const accessibleCount = await accessibleAction.count();
    console.log(`RED assertion: Cash history must expose [data-testid="${missingSelector}"] / accessible button "Adjust cash balance"; observed testID count=${selectorCount}, label count=${accessibleCount}.`);
    await page.screenshot({ path: process.env.ZIPPP_V11_RED_SCREENSHOT ?? "/tmp/zippp-08-04-cash-ui-red.png", animations: "disabled" });
    assert.ok(selectorCount === 1 || accessibleCount === 1, `RED expected Cash Activity to expose Adjust cash balance after authenticated history; observed selector count=${selectorCount}, accessible button count=${accessibleCount}`);
    assert.deepEqual(pageErrors, [], `no browser runtime errors: ${pageErrors.join(" | ")}`);
    throw new Error("Unexpected GREEN before local Cash adjustment UI implementation");
  } finally {
    restoreDate?.();
    await browser?.close().catch(() => {});
    await fixture?.close().catch(() => {});
  }
}

async function runCashGreen() {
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
    assert.equal(initial.state.settings.onboardingComplete, true, "authenticated local snapshot must pass before browser checks");
    const initialCash = initial.state.accounts.find(account => account.id === "cash" && account.kind === "cash");
    assert.ok(initialCash, "fixture includes stable Cash account ID");
    assert.equal(spendable(initial.state), 2_840_000);
    assert.equal(savings(initial.state), 350_000);
    assert.equal(includedBills(initial.state), 800_000);
    assert.deepEqual(initial.state.cashAdjustments ?? [], [], "fresh synthetic fixture has no Cash adjustments");

    restoreDate = freezeServerDate(nowISO);
    const created = await request(fixture.url, {
      method: "POST",
      headers: { ...headers, "Idempotency-Key": `v11c-ui-green-${process.env.ZIPPP_V11_COMPACT === "1" ? "360" : "390"}-history-001` },
      body: { type: "transaction.create", input: {
        title: "V11C Cash history fixture", amount: 12_000, date: "2024-03-12",
        accountId: initialCash.id, category: "Other", kind: "expense",
      } },
    });
    restoreDate();
    restoreDate = undefined;
    assert.ok(created.entityId, "seeded Cash expense has an HTTP entity ID");
    const seeded = await request(fixture.url, { headers });
    const seededCash = seeded.state.accounts.find(account => account.id === initialCash.id);
    assert.equal(seededCash.balance, initialCash.balance - 12_000);
    assert.equal(spendable(seeded.state), 2_828_000);
    assert.equal(savings(seeded.state), 350_000);
    assert.equal(includedBills(seeded.state), 800_000);
    assert.deepEqual(seeded.state.cashAdjustments ?? [], [], "seeded spending transaction is not an adjustment");
    assert.ok(seeded.state.transactions.some(tx => tx.id === created.entityId && tx.accountId === initialCash.id && tx.kind === "expense"), "Cash history expense reads back from authenticated SQLite snapshot");

    const baseTransactions = structuredClone(seeded.state.transactions);
    const baseCashHistory = baseTransactions.filter(tx => tx.accountId === initialCash.id || tx.toAccountId === initialCash.id);
    const baseSpendable = spendable(seeded.state);
    const baseSavings = savings(seeded.state);
    const baseObligations = includedBills(seeded.state);
    const baseForecast = baseSpendable - baseObligations;
    const baseSpending = marchSpending(seeded.state);
    const adjustmentAmount = 3_000;
    const countedBalance = seededCash.balance + adjustmentAmount;
    assert.equal(baseCashHistory.some(tx => tx.id === created.entityId), true);
    console.log(`08-04 GREEN authenticated fixture ready: test-a / ${session.spaceId}; Cash=${amountLabel(seededCash.balance)}; spendable=${amountLabel(baseSpendable)}; savings=${amountLabel(baseSavings)}; forecast=${amountLabel(baseForecast)}; March spending=${amountLabel(baseSpending)}; seeded Cash transaction=${created.entityId}.`);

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
    const pageErrors = [];
    const nonLoopback = new Set();
    const commandRequests = [];
    const fixtureUrl = new URL(fixture.url);
    const fixtureOrigin = fixtureUrl.origin;
    const matchesFixture = response => {
      const url = new URL(response.url());
      return url.origin === fixtureOrigin && url.pathname === fixtureUrl.pathname;
    };
    const waitSnapshot = () => page.waitForResponse(response => matchesFixture(response) && response.request().method() === "GET" && response.status() === 200, { timeout: 90_000 });
    const readSnapshot = async () => request(fixture.url, { headers });
    const readCashActivity = async () => {
      await page.getByTestId("screen-activity").waitFor({ state: "visible" });
      const cashBanner = await page.getByTestId("activity-wallet-filter").innerText();
      assert.ok(cashBanner.includes("Cash"), `Activity is scoped to Cash: ${cashBanner}`);
      const list = page.getByTestId("activity-transaction-list");
      const transactionRows = list.locator('[data-testid^="activity-row-"]');
      assert.equal(await transactionRows.count(), baseCashHistory.length, "Cash Activity displays each existing Cash transaction exactly once");
      for (const transaction of baseCashHistory) await page.getByTestId(`activity-row-${transaction.id}`).waitFor({ state: "visible" });
      assert.equal(await page.getByTestId(`activity-row-${created.entityId}`).count(), 1, "seeded Cash expense remains visible once");
      return cashBanner;
    };
    const assertMoney = async ({ wallet, savings: savingsAmount, forecast, spending, cashBalance }) => {
      await page.getByTestId("screen-money").waitFor({ state: "visible" });
      assert.equal(await page.getByTestId("money-wallet-balance").innerText(), amountLabel(wallet), "aggregate wallet balance matches the local snapshot");
      assert.equal(await page.getByTestId("money-savings").innerText(), amountLabel(savingsAmount), "Savings remains unchanged");
      assert.equal(await page.getByTestId("money-recorded-spending-amount").innerText(), amountLabel(spending), "historical expense spending remains transaction-derived");
      const forecastText = await page.getByTestId("money-forecast").innerText();
      for (const value of [wallet, baseObligations, forecast]) assert.ok(forecastText.includes(amountLabel(value)), `forecast displays ${amountLabel(value)}: ${forecastText}`);
      if (cashBalance !== undefined) assert.ok((await page.getByTestId("money-wallet-cash").innerText()).includes(amountLabel(cashBalance)), `Cash wallet row displays ${amountLabel(cashBalance)}`);
      return { wallet: amountLabel(wallet), savings: amountLabel(savingsAmount), forecast: amountLabel(forecast), spending: amountLabel(spending), text: forecastText };
    };

    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (["data:", "blob:", "file:"].includes(url.protocol) || ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) return route.continue();
      nonLoopback.add(route.request().url());
      return route.abort("blockedbyclient");
    });
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("request", requestEvent => {
      const url = new URL(requestEvent.url());
      if (url.origin !== fixtureOrigin || url.pathname !== fixtureUrl.pathname || requestEvent.method() !== "POST") return;
      try {
        const payload = requestEvent.postDataJSON();
        if (payload?.type) commandRequests.push({ payload });
      } catch {}
    });
    await Promise.all([waitSnapshot(), page.goto(web.href, { waitUntil: "load", timeout: 180_000 })]);
    await page.getByTestId("screen-home").waitFor({ state: "visible", timeout: 90_000 });
    assert.deepEqual([...nonLoopback], [], `browser made no non-loopback requests: ${[...nonLoopback].join(" | ")}`);

    await page.getByTestId("tab-money").click();
    const beforeMoney = await assertMoney({ wallet: baseSpendable, savings: baseSavings, forecast: baseForecast, spending: baseSpending, cashBalance: seededCash.balance });
    await page.getByTestId("money-wallet-cash").click();
    await readCashActivity();
    assert.equal(await page.getByTestId("cash-adjust-open").count(), 1, "Cash Activity exposes the local balance adjustment action after real Cash history loads");
    assert.equal(await page.getByRole("button", { name: "Adjust cash balance", exact: true }).count(), 1, "Cash adjustment action has the expected accessible label");

    // Canceling an unsubmitted count is a local navigation only.
    const beforeCancelCommands = commandRequests.length;
    await page.getByTestId("cash-adjust-open").click();
    await page.getByTestId("screen-cash-count").waitFor({ state: "visible" });
    await page.getByTestId("cash-adjust-screen").waitFor({ state: "visible" });
    assert.ok((await page.getByTestId("cash-adjust-recorded-balance").innerText()).includes(amountLabel(seededCash.balance)), "count screen captures the actual recorded Cash balance");
    await page.getByTestId("cash-adjust-cancel").click();
    await page.getByTestId("screen-activity").waitFor({ state: "visible" });
    assert.equal(commandRequests.length, beforeCancelCommands, "cancel from count sends no ledger command");
    let current = await readSnapshot();
    assert.equal(current.revision, seeded.revision, "cancel leaves local ledger revision unchanged");
    assert.deepEqual(current.state, seeded.state, "cancel leaves accounts, transactions, adjustments and all other state unchanged");
    console.log("Cancel GREEN passed: count form returns to Cash Activity without a command POST or SQLite state/revision change.");

    // Equal count displays the comparison but cannot confirm or write a zero-difference event.
    const beforeEqualCommands = commandRequests.length;
    await page.getByTestId("cash-adjust-open").click();
    await page.getByTestId("screen-cash-count").waitFor({ state: "visible" });
    await page.getByTestId("cash-adjust-count-input").fill(String(seededCash.balance));
    await page.getByTestId("cash-adjust-review").click();
    await page.getByTestId("screen-cash-adjustment-review").waitFor({ state: "visible" });
    await page.getByTestId("cash-adjust-compare-screen").waitFor({ state: "visible" });
    assert.ok((await page.getByTestId("cash-adjust-recorded-balance").innerText()).includes(amountLabel(seededCash.balance)));
    assert.ok((await page.getByTestId("cash-adjust-counted-balance").innerText()).includes(amountLabel(seededCash.balance)));
    assert.ok((await page.getByTestId("cash-adjust-delta").innerText()).includes(amountLabel(0)), "equal comparison shows a zero difference");
    assert.equal(await page.getByTestId("cash-adjust-confirm").count(), 0, "equal count has no confirmation action");
    assert.equal(commandRequests.length, beforeEqualCommands, "reviewing an equal count sends no ledger command");
    await page.getByTestId("cash-adjust-cancel").click();
    await page.getByTestId("screen-activity").waitFor({ state: "visible" });
    assert.equal(commandRequests.length, beforeEqualCommands, "canceling equal comparison sends no ledger command");
    current = await readSnapshot();
    assert.equal(current.revision, seeded.revision, "equal count and cancel do not advance local ledger revision");
    assert.deepEqual(current.state, seeded.state, "equal count creates no adjustment and changes no ledger state");
    console.log("Equal-count GREEN passed: recorded/count values compare equally, confirmation is absent, and review/cancel send no ledger command or state write.");

    // One non-zero accepted count updates only the Cash balance and immutable neutral history.
    const beforeConfirmCommands = commandRequests.length;
    await page.getByTestId("cash-adjust-open").click();
    await page.getByTestId("screen-cash-count").waitFor({ state: "visible" });
    await page.getByTestId("cash-adjust-count-input").fill(String(countedBalance));
    await page.getByTestId("cash-adjust-review").click();
    await page.getByTestId("screen-cash-adjustment-review").waitFor({ state: "visible" });
    await page.getByTestId("cash-adjust-compare-screen").waitFor({ state: "visible" });
    assert.ok((await page.getByTestId("cash-adjust-recorded-balance").innerText()).includes(amountLabel(seededCash.balance)), "review retains the exact recorded balance captured at count start");
    assert.ok((await page.getByTestId("cash-adjust-counted-balance").innerText()).includes(amountLabel(countedBalance)), "review displays the counted Cash balance");
    assert.ok((await page.getByTestId("cash-adjust-delta").innerText()).includes(`+${amountLabel(adjustmentAmount)}`), "review displays the exact positive difference");
    assert.ok((await page.getByTestId("cash-adjust-new-balance").innerText()).includes(amountLabel(countedBalance)), "review displays the resulting Cash balance");
    const reviewedScreenshot = output ? join(output, `cash-adjustment-review-${size.width}x${size.height}.png`) : null;
    if (reviewedScreenshot) await page.screenshot({ path: reviewedScreenshot, animations: "disabled" });
    assert.equal(commandRequests.length, beforeConfirmCommands, "count comparison itself sends no ledger command");

    const confirmResponse = page.waitForResponse(response => {
      if (!matchesFixture(response) || response.request().method() !== "POST") return false;
      try { return response.request().postDataJSON()?.type === "cash.adjust"; } catch { return false; }
    }, { timeout: 30_000 });
    await page.getByTestId("cash-adjust-confirm").click();
    const response = await confirmResponse;
    assert.equal(response.status(), 200, "authenticated cash.adjust command succeeds over actual local HTTP");
    const commandResult = await response.json();
    assert.equal(commandResult.entityId, commandResult.state.cashAdjustments.at(-1).id, "server returns the immutable adjustment event ID");
    assert.equal(commandRequests.length, beforeConfirmCommands + 1, "one confirmation sends exactly one ledger command");
    const sent = commandRequests.at(-1).payload;
    assert.deepEqual(sent, { type: "cash.adjust", input: { accountId: initialCash.id, expectedBalance: seededCash.balance, countedBalance } }, "UI sends only the stable Cash account and reviewed expected/counted balances");
    await page.getByTestId("screen-activity").waitFor({ state: "visible" });

    const adjustmentId = commandResult.entityId;
    const adjustmentRow = page.getByTestId(`cash-adjustment-row-${adjustmentId}`);
    await adjustmentRow.waitFor({ state: "visible" });
    const adjustmentText = await adjustmentRow.innerText();
    assert.ok(adjustmentText.includes(`+${amountLabel(adjustmentAmount)}`), `separate Cash history row shows the positive balance delta: ${adjustmentText}`);
    assert.equal(await adjustmentRow.locator("button, [role=button]").count(), 0, "history event row exposes no edit/delete action");

    current = await readSnapshot();
    assert.equal(current.revision, seeded.revision + 1, "single accepted count advances the ledger once");
    assert.equal(current.state.cashAdjustments?.length, 1, "exactly one immutable adjustment event was appended");
    const adjustment = current.state.cashAdjustments[0];
    assert.equal(adjustment.id, adjustmentId);
    assert.equal(adjustment.accountId, initialCash.id);
    assert.equal(adjustment.expectedBalance, seededCash.balance);
    assert.equal(adjustment.countedBalance, countedBalance);
    assert.equal(adjustment.delta, adjustmentAmount);
    assert.ok(adjustment.createdAt, "server supplies an adjustment timestamp");
    assert.deepEqual(current.state.transactions, seeded.state.transactions, "adjustment does not create, edit, or delete transaction rows");
    assert.equal(marchSpending(current.state), baseSpending, "historical March spending is unchanged");
    assert.equal(savings(current.state), baseSavings, "adjustment does not affect Savings");
    assert.equal(includedBills(current.state), baseObligations, "adjustment does not affect forecast obligations");
    assert.equal(spendable(current.state), baseSpendable + adjustmentAmount, "spendable wallet total changes by exactly the confirmed delta");
    const changedCash = current.state.accounts.find(account => account.id === initialCash.id);
    assert.equal(changedCash.balance, countedBalance, "Cash balance becomes the confirmed counted balance");
    for (const account of seeded.state.accounts.filter(account => account.id !== initialCash.id)) {
      assert.deepEqual(current.state.accounts.find(item => item.id === account.id), account, `non-Cash account ${account.id} is unchanged`);
    }
    console.log(`Confirm GREEN passed: one event ${adjustment.id}, ${amountLabel(adjustment.expectedBalance)} → ${amountLabel(adjustment.countedBalance)} (${amountLabel(adjustment.delta)}); no transaction/spending mutation.`);

    await page.getByTestId("tab-money").click();
    const afterMoney = await assertMoney({
      wallet: baseSpendable + adjustmentAmount, savings: baseSavings,
      forecast: baseForecast + adjustmentAmount, spending: baseSpending, cashBalance: countedBalance,
    });
    assert.ok(afterMoney.text.includes(amountLabel(baseSpendable + adjustmentAmount)), "wallet card includes the exact aggregate balance increase");
    assert.ok(afterMoney.text.includes(amountLabel(baseForecast + adjustmentAmount)), "forecast remaining increases by exactly the accepted delta");
    await page.getByTestId("money-wallet-cash").click();
    await readCashActivity();
    await adjustmentRow.waitFor({ state: "visible" });
    assert.equal(await page.getByTestId("activity-transaction-list").locator('[data-testid^="cash-adjustment-row-"]').count(), 1, "Cash Activity shows exactly one separate adjustment event");

    // The event is scoped to Cash history, never synthesized into the global transaction list.
    await page.getByTestId("activity-wallet-clear").click();
    assert.equal(await page.getByTestId("activity-wallet-filter").count(), 0, "clearing wallet scope restores ordinary Activity");
    const globalList = page.getByTestId("activity-transaction-list");
    assert.equal(await globalList.locator('[data-testid^="cash-adjustment-row-"]').count(), 0, "Cash adjustment is not presented as an unscoped transaction");
    assert.equal(await globalList.locator('[data-testid^="activity-row-"]').count(), seeded.state.transactions.length, "global Activity count remains exactly the transaction ledger count");
    for (const transaction of seeded.state.transactions) await page.getByTestId(`activity-row-${transaction.id}`).waitFor({ state: "visible" });
    await page.getByTestId("tab-money").click();
    await page.getByTestId("money-wallet-cash").click();
    await readCashActivity();
    await page.getByTestId(`cash-adjustment-row-${adjustmentId}`).waitFor({ state: "visible" });

    // A fresh browser document must reload the same synthetic SQLite event, without duplication.
    await page.reload({ waitUntil: "load", timeout: 180_000 });
    await page.getByTestId("screen-home").waitFor({ state: "visible", timeout: 90_000 });
    await page.getByTestId("tab-money").click();
    const reloadedMoney = await assertMoney({
      wallet: baseSpendable + adjustmentAmount, savings: baseSavings,
      forecast: baseForecast + adjustmentAmount, spending: baseSpending, cashBalance: countedBalance,
    });
    assert.equal(reloadedMoney.wallet, amountLabel(baseSpendable + adjustmentAmount));
    await page.getByTestId("money-wallet-cash").click();
    await readCashActivity();
    const reloadedRows = page.getByTestId("activity-transaction-list").locator('[data-testid^="cash-adjustment-row-"]');
    assert.equal(await reloadedRows.count(), 1, "one adjustment row persists after page reload");
    const persistedRow = await page.getByTestId(`cash-adjustment-row-${adjustmentId}`).innerText();
    assert.ok(persistedRow.includes(`+${amountLabel(adjustmentAmount)}`), "the same immutable event persists in Cash history after reload");
    const afterReload = await readSnapshot();
    assert.deepEqual(afterReload.state.cashAdjustments, [adjustment], "reload preserves the exact server-created history event without duplicate writes");
    assert.deepEqual(afterReload.state.transactions, seeded.state.transactions, "reload retains the original transaction ledger unchanged");
    assert.equal(marchSpending(afterReload.state), baseSpending, "reload leaves historical spending unchanged");
    assert.equal(commandRequests.filter(item => item.payload.type === "cash.adjust").length, 1, "reload does not replay or duplicate the adjustment command");

    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), size.width, "Cash Activity has no horizontal overflow");
    if (output) await page.screenshot({ path: join(output, `cash-adjustment-saved-${size.width}x${size.height}.png`), animations: "disabled" });
    assert.deepEqual(pageErrors, [], `no browser runtime errors: ${pageErrors.join(" | ")}`);
    assert.deepEqual([...nonLoopback], [], `all browser requests remain loopback: ${[...nonLoopback].join(" | ")}`);
    console.log(`08-04 GREEN passed at ${size.width}x${size.height}: cancel/equal are no-write; one confirmed adjustment survives reload; Cash wallet and forecast each rise exactly ${amountLabel(adjustmentAmount)}; Savings, spending, and all transactions are unchanged.`);
  } finally {
    restoreDate?.();
    await browser?.close().catch(() => {});
    await fixture?.close().catch(() => {});
  }
}

const mode = process.env.ZIPPP_V11_CASH_MODE ?? "green";
if (mode === "red") await runCashRed();
else if (mode === "green") await runCashGreen();
else throw new Error(`Unknown ZIPPP_V11_CASH_MODE=${mode}; expected green or red`);
