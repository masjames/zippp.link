// Start Expo Web on loopback with EXPO_PUBLIC_ZIPPP_LOCAL_API=1.
// From the root: node --experimental-transform-types --loader ./scripts/ts-loader.mjs apps/expo-compat/e2e/local-finance-v11.web.mjs
// Uses the owned QA fixture port :4328 unless ZIPPP_V11_API_PORT is overridden.
// This runner owns its fixture port exclusively. It never fakes app/API responses and blocks non-loopback requests.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "../../../node_modules/playwright/index.mjs";
import { openV11Fixture, v11Totals } from "./v11-local-fixture.mjs";

const web = new URL(process.env.ZIPPP_WEB_URL ?? "http://127.0.0.1:8098/demo");
assert.equal(web.protocol, "http:");
assert.ok(["127.0.0.1", "localhost"].includes(web.hostname));
const amount = value => `Rp${value.toLocaleString("id-ID")}`;
const port = Number(process.env.ZIPPP_V11_API_PORT ?? 4328);
assert(Number.isInteger(port) && port >= 1 && port <= 65535, "Expected a fixed local QA port");
const fixture = await openV11Fixture({ port });
let browser;
try {
  browser = await chromium.launch();
  const compact = process.env.ZIPPP_V11_COMPACT === "1";
  const viewport = compact ? { width: 360, height: 715 } : { width: 390, height: 844 };
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  const size = `${viewport.width}x${viewport.height}`;
  const output = process.env.ZIPPP_V11_SCREENSHOTS;
  if (output) await mkdir(output, { recursive: true });
  const capture = async name => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width, `${name} does not overflow horizontally`);
    if (output) await page.screenshot({ path: join(output, `${name}-${size}.png`), animations: "disabled" });
  };
  const errors = [];
  const nonLoopbackRequests = new Set();
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    const url = new URL(request.url());
    if (["data:", "blob:", "file:"].includes(url.protocol)) return;
    if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) nonLoopbackRequests.add(request.url());
  });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (["data:", "blob:", "file:"].includes(url.protocol) || ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) return route.continue();
    nonLoopbackRequests.add(route.request().url());
    return route.abort("blockedbyclient");
  });
  const snapshot = () => page.waitForResponse(r => r.url() === fixture.url && r.request().method() === "GET" && r.status() === 200, { timeout: 90_000 });
  const today = page.getByTestId("today-forecast");
  const maskedToday = async () => {
    const summary = await today.innerText();
    assert.ok(summary.includes("•••••"), "Today masks the wallet and estimate until requested");
    assert.ok(!summary.includes(amount(v11Totals.spendable)), "wallet balance is hidden by default");
    assert.ok(!summary.includes(amount(v11Totals.savings)), "savings are not disclosed in the Today forecast");
  };
  const displayedToday = async () => {
    await today.getByText(amount(v11Totals.remaining), { exact: true }).waitFor();
    const summary = await today.innerText();
    for (const value of [v11Totals.spendable, v11Totals.included]) assert.ok(summary.includes(amount(value)));
    assert.ok(!summary.includes(amount(v11Totals.savings)), "savings are separate from the Today forecast");
  };
  const displayedMoney = async () => {
    assert.equal(await page.getByTestId("money-wallet-balance").innerText(), amount(v11Totals.spendable));
    assert.equal(await page.getByTestId("money-savings").innerText(), amount(v11Totals.savings));
    const forecast = page.getByTestId("money-forecast");
    await forecast.getByText(amount(v11Totals.remaining), { exact: true }).waitFor();
    assert.ok(!(await forecast.innerText()).includes(amount(v11Totals.savings)), "savings remain separate from the forecast");
  };
  const displayedCashflow = async () => {
    const cashflow = page.getByTestId("cashflow-forecast");
    assert.equal(await cashflow.getByTestId("forecast-included-bills").innerText(), amount(v11Totals.included));
    assert.equal(await cashflow.getByTestId("cashflow-estimate-value").innerText(), amount(v11Totals.remaining));
    for (const label of ["V11 included rent", "V11 included utilities"]) await cashflow.getByText(label, { exact: true }).waitFor();
    assert.equal(await cashflow.getByText("V11 future bill", { exact: true }).count(), 0);
  };

  await Promise.all([snapshot(), page.goto(web.href, { waitUntil: "load", timeout: 180_000 })]);
  await today.waitFor();
  await maskedToday();
  await page.getByTestId("toggle-balance-amount").click();
  await displayedToday();
  for (const label of ["tab-home", "tab-activity", "tab-money", "today-type", "tab-receipt"]) await page.getByTestId(label).waitFor();
  await capture("today");
  await page.getByTestId("today-type").click();
  await page.getByTestId("screen-expense").waitFor();
  await page.getByTestId("back").click();
  await displayedToday();
  await page.getByTestId("tab-receipt").click();
  await page.getByTestId("screen-receipt").waitFor();
  await page.getByTestId("tab-home").click();
  await displayedToday();
  await page.getByTestId("today-cashflow-link").click();
  await page.getByTestId("screen-plans").waitFor();
  await displayedCashflow();
  await page.getByTestId("tab-money").click();
  assert.equal(await today.count(), 0, "Today is no longer the active screen");
  await displayedMoney();
  await capture("money");
  await page.getByTestId("money-recorded-spending").click();
  await page.getByTestId("screen-activity").waitFor();
  await page.getByTestId("activity-list-heading").waitFor();
  const activity = page.getByTestId("activity-transaction-list");
  await activity.getByText("V1.1 fixture calibration", { exact: true }).waitFor();
  await page.getByTestId("activity-period-banner").waitFor();
  assert.equal(await activity.getByText("Transfers", { exact: true }).count(), 0, "Period drilldown includes expenses only");
  await capture("activity-period");
  await page.getByTestId("activity-period-clear").click();
  assert.equal(await page.getByTestId("activity-period-banner").count(), 0);
  await page.getByRole("button", { name: "All", exact: true }).click();
  assert.ok(await activity.getByText("Transfers", { exact: true }).count() > 0, "Ordinary Activity All retains transfers after Clear");
  await capture("activity");

  await page.getByTestId("tab-money").click();
  await displayedMoney();
  await page.getByTestId("money-forecast").click();
  await page.getByTestId("screen-plans").waitFor();
  await displayedCashflow();
  await capture("cashflow");

  await fixture.verifyRestart();
  await Promise.all([snapshot(), page.reload({ waitUntil: "load" })]);
  await today.waitFor();
  await maskedToday();
  await page.getByTestId("toggle-balance-amount").click();
  await displayedToday();
  await capture("today");
  await page.getByTestId("tab-money").click();
  await displayedMoney();
  assert.deepEqual(errors, []);
  assert.deepEqual([...nonLoopbackRequests], [], `Unexpected non-loopback request(s): ${[...nonLoopbackRequests].join(", ")}`);
  console.log(`v1.1 Today, Money, Cash flow, and Activity passed at ${size} on real loopback HTTP/SQLite, including service restart/browser reload.`);
} finally {
  try { await browser?.close(); } finally { await fixture.close(); }
}
