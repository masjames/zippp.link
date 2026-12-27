// Development QA only. Drives the synthetic SQLite ledger through authenticated loopback HTTP.
// Run Expo Web separately with EXPO_PUBLIC_ZIPPP_LOCAL_API=1 and no dotenv/providers.
// This test owns fixture port :4328; it never mocks browser/API responses.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "../../../node_modules/playwright/index.mjs";
import { openV11Fixture } from "./v11-local-fixture.mjs";

const REAL_DATE = globalThis.Date;
const DEFAULT_WEB_URL = "http://127.0.0.1:8099/demo";
const web = new URL(process.env.ZIPPP_WEB_URL ?? DEFAULT_WEB_URL);
assert.equal(web.protocol, "http:");
assert.ok(["127.0.0.1", "localhost"].includes(web.hostname), "Period QA must use loopback Expo Web");
const port = Number(process.env.ZIPPP_V11_API_PORT ?? 4328);
assert.equal(port, 4328, "08-02 exclusively owns synthetic fixture port 4328");
const amountLabel = value => `Rp${value.toLocaleString("id-ID")}`;
const dateLabel = value => new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
}).format(new REAL_DATE(`${value}T12:00:00.000Z`));
const periodTestId = (start, end) => `period-option-${start}-${end}`;
async function captureViewport(page, path, label) {
  const viewport = page.viewportSize();
  assert.ok(viewport, "Playwright viewport is configured");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width, `${label} has no horizontal overflow`);
  await page.screenshot({ path, animations: "disabled" });
}

// The local server uses Date for local-only transaction and transfer dates.
// Freeze it only while seeding, then restore the real process clock before Playwright runs.
function freezeServerDate(isoDay) {
  const fixedTime = new REAL_DATE(`${isoDay}T12:00:00.000Z`).getTime();
  globalThis.Date = class FrozenDate extends REAL_DATE {
    constructor(...args) { super(...(args.length ? args : [fixedTime])); }
    static now() { return fixedTime; }
  };
  return () => { globalThis.Date = REAL_DATE; };
}

const scenarios = [
  {
    name: "leap-month-and-empty-period",
    now: "2024-03-15",
    entries: [
      { key: "march-start", title: "V11P March start", amount: 11_100, date: "2024-03-01", kind: "expense" },
      { key: "march-end", title: "V11P March end", amount: 31_300, date: "2024-03-31", kind: "expense" },
      { key: "after-march", title: "V11P after March", amount: 41_000, date: "2024-04-01", kind: "expense" },
      { key: "leap-start", title: "V11P leap start", amount: 11_000, date: "2024-02-01", kind: "expense" },
      { key: "leap-end", title: "V11P leap end", amount: 29_000, date: "2024-02-29", kind: "expense" },
      { key: "march-income", title: "V11P March income", amount: 25_000, date: "2024-03-20", kind: "income" },
    ],
    transfer: { fromId: "daily", toId: "wallet", amount: 100_000 },
    periods: [
      { mode: "cycle", start: "2024-03-01", end: "2024-03-31", total: 2_564_400, rangeTitles: ["V11P March start", "V11P March end"], absentTitles: ["V11P after March", "V11P March income", "Transfers"] },
      { mode: "cycle", start: "2024-02-01", end: "2024-02-29", total: 40_000, rangeTitles: ["V11P leap start", "V11P leap end"], absentTitles: ["V11P March start", "V11P after March"] },
      { mode: "cycle", start: "2024-01-01", end: "2024-01-31", total: 0, rangeTitles: [], absentTitles: ["V11P leap start", "V11P March start"] },
      { mode: "month", start: "2024-02-01", end: "2024-02-29", total: 40_000, rangeTitles: ["V11P leap start", "V11P leap end"], absentTitles: ["V11P March start", "V11P after March"] },
    ],
  },
  {
    name: "year-boundary",
    now: "2024-01-15",
    entries: [
      { key: "december-start", title: "V11P December start", amount: 12_000, date: "2023-12-01", kind: "expense" },
      { key: "december-end", title: "V11P December end", amount: 31_000, date: "2023-12-31", kind: "expense" },
      { key: "january-start", title: "V11P January start", amount: 10_000, date: "2024-01-01", kind: "expense" },
      { key: "january-end", title: "V11P January end", amount: 25_000, date: "2024-01-31", kind: "expense" },
      { key: "february-outside", title: "V11P February outside", amount: 7_000, date: "2024-02-01", kind: "expense" },
      { key: "january-income", title: "V11P January income", amount: 18_000, date: "2024-01-10", kind: "income" },
    ],
    transfer: { fromId: "daily", toId: "wallet", amount: 100_000 },
    periods: [
      { mode: "month", start: "2024-01-01", end: "2024-01-31", total: 2_557_000, rangeTitles: ["V11P January start", "V11P January end"], absentTitles: ["V11P December start", "V11P February outside", "V11P January income", "Transfers"] },
      { mode: "month", start: "2023-12-01", end: "2023-12-31", total: 43_000, rangeTitles: ["V11P December start", "V11P December end"], absentTitles: ["V11P January start", "V11P February outside"] },
    ],
  },
];

async function jsonRequest(url, { method = "GET", headers = {}, body } = {}) {
  const response = await fetch(url, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await response.json();
  assert.equal(response.status, 200, `HTTP fixture ${method} ${url} returned ${response.status}: ${data.code ?? ""}`);
  return data;
}

async function seedAndRead(fixture, scenario) {
  const session = await jsonRequest(`${fixture.url}/session`, { method: "POST", body: { identity: "test-a" } });
  assert.equal(session.spaceId, "space-a");
  const headers = { Authorization: `Bearer ${session.token}`, "X-Space-Id": session.spaceId };
  let sequence = 0;
  const command = async (type, input) => jsonRequest(fixture.url, {
    method: "POST",
    headers: { ...headers, "Idempotency-Key": `v11p-${scenario.name}-${++sequence}` },
    body: { type, input },
  });
  const initial = await jsonRequest(fixture.url, { headers });
  assert.equal(initial.state.settings.onboardingComplete, true, "08-01 synthetic fixture must be readable before period seeding");
  assert.equal(initial.state.settings.cycleDay, 1);
  const initialSpendable = initial.state.accounts.filter(account => account.kind !== "savings").reduce((sum, account) => sum + account.balance, 0);
  const initialSavings = initial.state.accounts.filter(account => account.kind === "savings").reduce((sum, account) => sum + account.balance, 0);
  assert.equal(initialSpendable, 2_840_000, "08-01 spendable fixture prerequisite");
  assert.equal(initialSavings, 350_000, "08-01 savings fixture prerequisite");
  const [year, month] = scenario.now.split("-").map(Number);
  const nextMonthStart = new REAL_DATE(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const includedBills = initial.state.bills.filter(bill => !bill.paid && bill.date < nextMonthStart);
  assert.equal(includedBills.reduce((sum, bill) => sum + bill.amount, 0), 800_000, "08-01 included-bill fixture prerequisite");

  const ids = {};
  for (const entry of scenario.entries) {
    const result = await command("transaction.create", {
      title: entry.title, amount: entry.amount, date: entry.date,
      accountId: "daily", category: "Other", kind: entry.kind,
    });
    ids[entry.key] = result.entityId;
    assert.ok(ids[entry.key], `fixture transaction ${entry.key} must be persisted over HTTP`);
  }
  const transfer = await command("account.transfer", scenario.transfer);
  ids.transfer = transfer.entityId;
  assert.ok(ids.transfer, "transfer fixture must be persisted over HTTP");
  const stateResponse = await jsonRequest(fixture.url, { headers });
  const state = stateResponse.state;
  assert.deepEqual(state.transactions.filter(tx => Object.values(ids).includes(tx.id)).length, scenario.entries.length + 1);
  const spendable = state.accounts.filter(account => account.kind !== "savings").reduce((sum, account) => sum + account.balance, 0);
  const savings = state.accounts.filter(account => account.kind === "savings").reduce((sum, account) => sum + account.balance, 0);
  assert.equal(savings, 350_000, "period fixtures must not move savings");
  assert.equal(state.bills.filter(bill => !bill.paid && bill.date < nextMonthStart).reduce((sum, bill) => sum + bill.amount, 0), 800_000);
  const forecast = spendable - 800_000;
  console.log(`Fixture prereq passed over authenticated HTTP/SQLite: ${scenario.name}, ${scenario.now}, spendable ${amountLabel(initialSpendable)}, savings ${amountLabel(initialSavings)}, included bills Rp800,000; period entries ${scenario.entries.length} + transfer persisted; post-seed forecast ${amountLabel(forecast)}.`);
  return { state, ids, spendable, savings, forecast };
}

function expectedRows(snapshot, start, end) {
  return snapshot.state.transactions.filter(tx => tx.kind === "expense" && tx.date >= start && tx.date <= end);
}

async function moneySnapshot(page, fixtureState) {
  const wallet = await page.getByTestId("money-wallet-balance").innerText();
  const savings = await page.getByTestId("money-savings").innerText();
  const forecast = await page.getByTestId("money-forecast").innerText();
  assert.equal(wallet, amountLabel(fixtureState.spendable));
  assert.equal(savings, amountLabel(fixtureState.savings));
  for (const expected of [fixtureState.spendable, 800_000, fixtureState.forecast]) {
    assert.ok(forecast.includes(amountLabel(expected)), `Money forecast should retain ${amountLabel(expected)}: ${forecast}`);
  }
  return { wallet, savings, forecast };
}

async function assertSelectedRange(page, range) {
  const selected = await page.getByTestId("money-recorded-spending-range").innerText();
  assert.ok(selected.includes(dateLabel(range.start)), `Money range should show inclusive start ${range.start}: ${selected}`);
  assert.ok(selected.includes(dateLabel(range.end)), `Money range should show inclusive end ${range.end}: ${selected}`);
  assert.equal(await page.getByTestId("money-recorded-spending-amount").innerText(), amountLabel(range.total));
}

async function assertActivityRange(page, range, snapshot) {
  await page.getByTestId("screen-activity").waitFor({ state: "visible" });
  const banner = page.getByTestId("activity-period-banner");
  const bannerText = await banner.innerText();
  assert.ok(bannerText.includes(dateLabel(range.start)), `Activity period should show ${range.start}: ${bannerText}`);
  assert.ok(bannerText.includes(dateLabel(range.end)), `Activity period should show ${range.end}: ${bannerText}`);
  const list = page.getByTestId("activity-transaction-list");
  const expected = expectedRows(snapshot, range.start, range.end);
  const rendered = list.locator('[data-testid^="transaction-"]');
  assert.equal(await rendered.count(), expected.length, "Activity period contains expenses only and uses inclusive date bounds");
  for (const transaction of expected) await page.getByTestId(`transaction-${transaction.id}`).waitFor({ state: "visible" });
  for (const title of range.absentTitles) assert.equal(await list.getByText(title, { exact: true }).count(), 0, `Activity must exclude ${title}`);
  for (const title of range.rangeTitles) await list.getByText(title, { exact: true }).waitFor({ state: "visible" });
}

async function selectPeriod(page, range, snapshot, baseMoney, screenshot) {
  await page.getByTestId("money-period-picker").click();
  await page.getByTestId("screen-spending-period").waitFor({ state: "visible" });
  await page.getByTestId(`period-mode-${range.mode}`).click();
  const option = page.getByTestId(periodTestId(range.start, range.end));
  await option.waitFor({ state: "visible" });
  if (screenshot) await captureViewport(page, screenshot.replace(/\.png$/, "-picker.png"), "spending period picker");
  await option.click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  await assertSelectedRange(page, range);
  assert.deepEqual(await moneySnapshot(page, snapshot), baseMoney, "Period browsing must not change current wallets, savings, or forecast");
  if (screenshot) await captureViewport(page, screenshot, "Money selected period");

  await page.getByTestId("money-recorded-spending").click();
  await assertActivityRange(page, range, snapshot);
  if (screenshot) await captureViewport(page, screenshot.replace(/\.png$/, "-activity.png"), "period Activity");
  await page.getByTestId("activity-period-clear").click();
  assert.equal(await page.getByTestId("activity-period-banner").count(), 0, "Clear restores ordinary unscoped Activity");
  await page.getByRole("button", { name: "All", exact: true }).click();
  const ordinaryActivity = page.getByTestId("activity-transaction-list");
  assert.ok(await ordinaryActivity.getByText("Transfers", { exact: true }).count() > 0, "Ordinary Activity All includes transfers");
  await page.getByRole("button", { name: "Expenses", exact: true }).click();
  const expenseRows = page.getByTestId("activity-transaction-list").locator('[data-testid^="transaction-"]');
  const allExpenses = snapshot.state.transactions.filter(tx => tx.kind === "expense");
  assert.equal(await expenseRows.count(), allExpenses.length, "Ordinary Activity expense filter remains available after clear");
  await page.getByTestId("tab-money").click();
  await page.getByTestId("screen-money").waitFor({ state: "visible" });
  assert.deepEqual(await moneySnapshot(page, snapshot), baseMoney);
}

async function runScenario(scenario, { redOnly = false, viewport, screenshotDir } = {}) {
  let restoreServerDate;
  let fixture;
  let browser;
  try {
    const now = new REAL_DATE(`${scenario.now}T12:00:00.000Z`);
    restoreServerDate = freezeServerDate(scenario.now);
    fixture = await openV11Fixture({ port, now });
    const snapshot = await seedAndRead(fixture, scenario);
    restoreServerDate();
    restoreServerDate = undefined;

    browser = await chromium.launch();
    const context = await browser.newContext({ viewport, timezoneId: "UTC", reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.addInitScript(time => {
      const NativeDate = Date;
      class FrozenDate extends NativeDate {
        constructor(...args) { super(...(args.length ? args : [time])); }
        static now() { return time; }
      }
      window.Date = FrozenDate;
    }, now.getTime());
    const errors = [];
    const nonLoopback = new Set();
    const observedLocalRequests = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      const url = new URL(request.url());
      if (["data:", "blob:", "file:"].includes(url.protocol)) return;
      if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) nonLoopback.add(request.url());
      if (url.pathname.includes("/api/local-finance")) observedLocalRequests.push(`${request.method()} ${url.origin}${url.pathname}`);
    });
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (["data:", "blob:", "file:"].includes(url.protocol) || ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) return route.continue();
      nonLoopback.add(route.request().url());
      return route.abort("blockedbyclient");
    });
    const fixtureOrigin = new URL(fixture.url).origin;
    const snapshotResponse = () => page.waitForResponse(response => {
      const url = new URL(response.url());
      return url.origin === fixtureOrigin && url.pathname === new URL(fixture.url).pathname && response.request().method() === "GET" && response.status() === 200;
    }, { timeout: 90_000 });
    try {
      await Promise.all([snapshotResponse(), page.goto(web.href, { waitUntil: "load", timeout: 180_000 })]);
    } catch (error) {
      console.error(`Fixture-read diagnostic: expected ${fixture.url}; observed ${observedLocalRequests.join(" | ") || "no /api/local-finance browser request"}`);
      throw error;
    }
    await page.getByTestId("today-forecast").waitFor({ state: "visible" });
    const today = await page.getByTestId("today-forecast").innerText();
    assert.ok(today.includes("•••••"), "08-01 Today begins masked");
    assert.ok(!today.includes(amountLabel(snapshot.spendable)), "Today keeps current wallet totals masked");
    assert.ok(!today.includes(amountLabel(snapshot.savings)), "Today does not disclose savings");
    await page.getByTestId("tab-money").click();
    await page.getByTestId("screen-money").waitFor({ state: "visible" });
    const baseMoney = await moneySnapshot(page, snapshot);
    if (screenshotDir) {
      await mkdir(screenshotDir, { recursive: true });
      await page.screenshot({ path: join(screenshotDir, `${scenario.name}-money-${viewport.width}x${viewport.height}.png`), animations: "disabled" });
    }

    // Acceptance RED: on the unimplemented baseline this must be the first failing assertion.
    await page.getByTestId("money-period-picker").waitFor({ state: "visible", timeout: 6_000 });
    if (redOnly) throw new Error("The expected missing money-period-picker was unexpectedly present; do not publish a RED marker.");

    for (const range of scenario.periods) {
      const screenshot = screenshotDir
        ? join(screenshotDir, `${scenario.name}-${range.start}-${range.end}-${viewport.width}x${viewport.height}.png`)
        : undefined;
      await selectPeriod(page, range, snapshot, baseMoney, screenshot);
    }
    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    assert.deepEqual([...nonLoopback], [], `Unexpected non-loopback requests: ${[...nonLoopback].join(", ")}`);
    console.log(`08-02 period scenario ${scenario.name} passed at ${viewport.width}x${viewport.height}; fixture was read and seeded through authenticated loopback HTTP/SQLite.`);
  } finally {
    restoreServerDate?.();
    try { await browser?.close(); } finally { await fixture?.close(); }
  }
}

const compact = process.env.ZIPPP_V11_COMPACT === "1";
const viewport = compact ? { width: 360, height: 715 } : { width: 390, height: 844 };
const screenshotDir = process.env.ZIPPP_V11_SCREENSHOTS;
const redOnly = process.env.ZIPPP_V11_RED_ONLY === "1";
await runScenario(scenarios[0], { redOnly, viewport, screenshotDir });
if (!redOnly) await runScenario(scenarios[1], { viewport, screenshotDir });
