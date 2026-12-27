// Top-up pages on Expo Web (port 8096). Run from the repo root: node apps/expo-compat/e2e/topup.web.mjs
// Every /api/auth and /api/topup call is intercepted: no payment provider, no server billing ledger is touched.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "../../../node_modules/playwright/index.mjs";

const wording = readFileSync(new URL("../../../spec/wording.txt", import.meta.url), "utf8");
const w = (key) => { const m = wording.match(new RegExp(`^## ${key.replaceAll(".", "\\.")}\\.en\\n(.*)$`, "m")); assert.ok(m, key); return m[1]; };
const origin = new URL(process.env.ZIPPP_WEB_URL ?? "http://localhost:8096/demo").origin;

const created = [];
let qrisPolls = 0;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.route("**/api/auth/session", (r) => r.fulfill({ json: { signedIn: true, userId: "user-a" } }));
await page.route("**/api/topup/config", (r) => r.fulfill({ json: {
  ok: true, region: "id", gopay: true, qris: true, minIdr: 10000, maxIdr: 1000000, idrPerCredit: 1000, presets: [25000, 50000, 100000],
  inviteMismatch: null, paddle: { configured: false, clientToken: "", priceId: "", env: "sandbox", credits: 0, usd: 0 },
} }));
await page.route(/\/api\/topup\/qris(\/.*)?$/, async (r) => {
  if (r.request().method() === "POST") { created.push(JSON.parse(r.request().postData())); return r.fulfill({ json: { ok: true, order: { id: "q-1", checkoutUrl: "https://example.invalid/pay" } } }); }
  qrisPolls++;
  return r.fulfill({ json: { ok: true, order: { id: "q-1", amount: 50000, credits: 50, status: qrisPolls > 1 ? "succeeded" : "pending", expiresAt: Date.now() + 600000, checkoutUrl: "https://example.invalid/pay" } } });
});
await page.route(/\/api\/topup\/orders\/g-1$/, (r) => r.fulfill({ json: { ok: true,
  order: { id: "g-1", baseIdr: 50000, payIdr: 50123, state: "pending", expiresAt: Date.now() + 600000 }, gopay: { number: "0812-0000-0000", name: "Synthetic Receiver" } } }));

await page.goto(`${origin}/topup`, { waitUntil: "load", timeout: 180000 });
await page.getByText(w("app.topup.choose")).waitFor({ timeout: 180000 });
await page.getByTestId("preset-50000").click();
await page.getByText(w("app.credits.balance").replace("{count}", "50")).waitFor();
await page.getByLabel(w("app.topup.custom"), { exact: true }).fill("75000");
await page.getByText(w("app.credits.balance").replace("{count}", "75")).waitFor();
await page.getByTestId("preset-50000").click();
await page.screenshot({ path: "/tmp/zippp-e2e-topup.png" });
await page.getByRole("button", { name: w("app.topup.qris.pay") }).click();
await page.waitForURL(/\/topup\/qris\/q-1$/);
assert.deepEqual(created, [{ amountIdr: 50000 }]);
await page.getByText(w("app.qris.paid")).waitFor({ timeout: 15000 });
await page.getByText(w("app.qris.credits").replace("{count}", "50")).waitFor();
// The top-up page stays mounted underneath with a hidden "Rp50.000" preset; check the visible amount.
await page.locator("text=/Rp\\s?50\\.000/ >> visible=true").first().waitFor();

await page.goto(`${origin}/topup/order/g-1`, { waitUntil: "load" });
await page.getByText("0812-0000-0000").waitFor({ timeout: 60000 });
await page.getByText(/Rp\s?50\.123/).waitFor();
await page.getByRole("button", { name: w("app.order.paid") }).waitFor();
await page.screenshot({ path: "/tmp/zippp-e2e-order.png" });
await page.getByTestId("back").click();
await page.waitForURL(/\/demo/);

console.log("errors:", JSON.stringify(errors));
assert.deepEqual(errors, []);
await browser.close();
console.log("topup flow ok");
