// Accessibility sweep of the one UI on Expo Web (preview mode, port 8097). Run from the repo root:
//   node apps/expo-compat/e2e/a11y.web.mjs
// For each of the 18 screens: every interactive element has an accessible name, meets the WCAG 2.2
// minimum target size (24 × 24 CSS px, 2.5.8), and images have alternative text. Contrast is covered by
// the Brand v3 token checks (M2), not here.
import assert from "node:assert/strict";
import { chromium } from "../../../node_modules/playwright/index.mjs";
const url = process.env.ZIPPP_WEB_URL ?? "http://localhost:8097/demo";
const keys = ["welcome", "setup", "home", "expense", "receipt", "inbox", "receiptReview", "income", "activity", "transaction",
  "spending", "accounts", "plans", "bill", "goal", "coaching", "settings", "wellbeing"];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(url, { waitUntil: "load" });
await page.getByTestId("route-welcome").waitFor({ timeout: 180000 });

const problems = [];
for (const key of keys) {
  await page.getByTestId(`route-${key}`).click();
  await page.waitForTimeout(400);
  const found = await page.evaluate(() => {
    const out = [];
    const nameOf = (el) => {
      const labelled = el.getAttribute("aria-labelledby");
      const byId = labelled ? labelled.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ") : "";
      const label = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent ?? "" : "";
      return (el.getAttribute("aria-label") || byId || label || el.textContent || el.getAttribute("title") || el.getAttribute("placeholder") || "").trim();
    };
    const roles = 'button, a[href], input, select, textarea, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"]';
    // Only the phone column (the wide-layout sidebar is a preview tool, not the app).
    const scope = document.querySelector('[data-testid="route-welcome"]')?.closest("div")?.parentElement?.parentElement?.parentElement?.nextElementSibling ?? document.body;
    for (const el of scope.querySelectorAll(roles)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === "hidden") continue;
      // Hidden form proxies (UI SDK radio/select inputs) are not interactive and are hidden from assistive tech.
      if (el.closest('[aria-hidden="true"]') || (el.getAttribute("tabindex") === "-1" && r.width <= 2 && r.height <= 2)) continue;
      const name = nameOf(el);
      const what = `${el.tagName.toLowerCase()}${el.getAttribute("role") ? `[${el.getAttribute("role")}]` : ""} "${name.slice(0, 40)}"`;
      if (!name) out.push(`no accessible name: ${what} ${el.outerHTML.slice(0, 120)}`);
      // Inline text links inside sentences are exempt from 2.5.8; everything else must reach 24 × 24.
      const inline = el.tagName === "A" && getComputedStyle(el).display === "inline";
      if (!inline && (r.width < 24 || r.height < 24)) out.push(`target ${Math.round(r.width)}×${Math.round(r.height)} < 24: ${what}`);
    }
    for (const img of scope.querySelectorAll("img")) if (!img.getAttribute("alt") && img.getAttribute("aria-hidden") !== "true") out.push(`img without alt: ${img.src.slice(0, 60)}`);
    return out;
  });
  for (const p of found) problems.push(`${key}: ${p}`);
}
await browser.close();
console.log(problems.length ? problems.join("\n") : "no problems");
assert.deepEqual(problems, []);
console.log("a11y sweep ok");
