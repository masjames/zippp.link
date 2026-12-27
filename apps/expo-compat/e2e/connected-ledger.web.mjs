// Connected one-UI check on Expo Web. Start Expo Web with EXPO_PUBLIC_ZIPPP_CONNECTED=1 on port 8096, then run from the repo root:
//   node --experimental-transform-types --loader ./scripts/ts-loader.mjs apps/expo-compat/e2e/connected-ledger.web.mjs
// /api/ledger is answered by the real reducer over an in-memory Sheet. No Google calls.
import assert from "node:assert/strict";
import { chromium } from "../../../node_modules/playwright/index.mjs";
const { mutateLedger, readLedger } = await import("../../../src/lib/ledger/connected.ts");
const { serializeWorkbook, emptyLedgerState, TABS } = await import("../../../src/lib/ledger/sheet-format.ts");
// In-memory user Sheet behind the real reducer.
let tabs = structuredClone(serializeWorkbook(emptyLedgerState(), 0, "", []));
const io = {
  async read() { return structuredClone(tabs); },
  async readRevision() { return Number(tabs.settings.find((r) => r[0] === "revision")?.[1] ?? 0); },
  async write(next, prev) { const c = structuredClone(next); for (const k of Object.keys(TABS)) while (c[k].length < (prev[k] ?? 0)) c[k].push(TABS[k].headers.map(() => "")); tabs = c; },
};
const calls = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route("**/api/ledger", async (route) => {
  const r = route.request();
  calls.push(`${r.method()} key=${r.headers()["idempotency-key"] ?? "-"}`);
  try {
    const snap = r.method() === "GET" ? await readLedger(io) : await mutateLedger(io, "user-a", r.headers()["idempotency-key"], JSON.parse(r.postData()));
    await route.fulfill({ json: { ...snap, identity: "connected", spaceId: "personal" } });
  } catch (e) { await route.fulfill({ status: e.status ?? 500, json: { code: e.message } }); }
});
await page.goto(process.env.ZIPPP_WEB_URL ?? "http://localhost:8096/demo", { waitUntil: "load", timeout: 180000 });
await page.screenshot({ path: "/tmp/zippp-e2e-c1-welcome.png" });
await page.getByRole("button", { name: "Set up my money" }).click();
await page.waitForTimeout(800);
await page.screenshot({ path: "/tmp/zippp-e2e-c2-setup.png" });
await page.getByLabel(/Account name/i).fill("BCA");
await page.getByLabel(/Opening balance|Current balance|balance/i).first().fill("500000");
await page.getByRole("button", { name: /Add account and continue|Add account/i }).first().click();
await page.waitForTimeout(1500);
await page.screenshot({ path: "/tmp/zippp-e2e-c3-home.png" });
await page.getByRole("button", { name: "Record expense" }).first().click();
await page.waitForTimeout(800);
await page.getByLabel("Amount (Rp)").fill("42000");
await page.getByLabel("What was it for?").fill("Lunch");
await page.getByRole("button", { name: "Save expense" }).click();
await page.waitForTimeout(1500);
await page.screenshot({ path: "/tmp/zippp-e2e-c4-after-expense.png" });
await page.reload({ waitUntil: "load" });
await page.waitForTimeout(1500);
await page.screenshot({ path: "/tmp/zippp-e2e-c5-reload.png" });
console.log("home text after reload:", (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 400));
console.log("transactions tab:", JSON.stringify(tabs.transactions));
console.log("accounts tab:", JSON.stringify(tabs.accounts));
console.log("settings onboarding:", JSON.stringify(tabs.settings.find((r) => r[0] === "onboardingComplete")));
console.log("calls:", calls.join(" | "));
console.log("errors:", errors.slice(0, 5));
assert.equal(tabs.accounts[1][3], 458000);
assert.equal(tabs.transactions.length, 2);
assert.equal(tabs.transactions[1][3], "Lunch");
assert.deepEqual(errors, []);
await browser.close();
