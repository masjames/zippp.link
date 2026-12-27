// In-memory preview of the one UI on Expo Web (no EXPO_PUBLIC_ZIPPP_* flags, port 8097). Run from the repo root:
//   node apps/expo-compat/e2e/preview-screens.web.mjs
// Opens every screen from the wide-layout sidebar, checks its header, records one expense, and fails on any page error.
import assert from "node:assert/strict";
import { chromium } from "../../../node_modules/playwright/index.mjs";
const url = process.env.ZIPPP_WEB_URL ?? "http://localhost:8097/demo";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(url, { waitUntil: "load" });
const keys = ["welcome", "setup", "home", "expense", "receipt", "inbox", "receiptReview", "income", "activity", "transaction",
  "spending", "accounts", "plans", "bill", "goal", "coaching", "settings", "wellbeing"];
await page.getByTestId("route-welcome").waitFor({ timeout: 180000 });

const visited = [];
for (const key of keys) {
  const route = page.getByTestId(`route-${key}`);
  const title = await route.getAttribute("aria-label");
  await route.click();
  if (key === "welcome") {
    // Welcome has no header; it shows the promise and the start actions.
    await page.getByRole("heading").first().waitFor();
  } else if (key === "home") {
    await page.getByRole("button", { name: "Record expense" }).waitFor();
  } else {
    await page.getByRole("heading", { name: title, exact: true }).waitFor({ timeout: 10000 });
  }
  visited.push(title);
}
assert.equal(visited.length, 18);

// One store action end to end: record an expense and see it on Home.
await page.getByTestId("route-home").click();
await page.getByRole("button", { name: "Record expense" }).click();
await page.getByLabel("Amount (Rp)").fill("12345");
await page.getByLabel("What was it for?").fill("Split check");
await page.getByRole("radio", { name: "Transport" }).click();
await page.getByRole("button", { name: "Save expense" }).click();
await page.getByText("Split check").first().waitFor({ timeout: 10000 });
// Back from a sub screen returns to its parent.
// Chips, the amount field and back are agent-addressable UI SDK parts.
await page.getByTestId("route-spending").click();
await page.getByTestId("back").click();
await page.getByRole("button", { name: "Record expense" }).waitFor();

console.log("screens:", visited.join(" | "));
console.log("errors:", JSON.stringify(errors));
assert.deepEqual(errors, []);
await browser.close();
console.log("preview flow ok");
