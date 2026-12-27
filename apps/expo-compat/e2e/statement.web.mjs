// Statement import over the connected Sheet on Expo Web (EXPO_PUBLIC_ZIPPP_CONNECTED=1, port 8096). Run from the repo root:
//   node --experimental-transform-types --loader ./scripts/ts-loader.mjs apps/expo-compat/e2e/statement.web.mjs
// /api/ledger and /api/ledger/statement use the real reducer, parser and duplicate check over an in-memory Sheet. No Google calls.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "../../../node_modules/playwright/index.mjs";
const { mutateLedger, readLedger } = await import("../../../src/lib/ledger/connected.ts");
const { serializeWorkbook, emptyLedgerState, TABS } = await import("../../../src/lib/ledger/sheet-format.ts");
const { existingStatementKeys, parseStatement, statementKey } = await import("../../../src/lib/local-finance/statement.ts");

const wording = readFileSync(new URL("../../../spec/wording.txt", import.meta.url), "utf8");
const w = (key) => { const m = wording.match(new RegExp(`^## ${key.replaceAll(".", "\\.")}\\.en\\n(.*)$`, "m")); assert.ok(m, key); return m[1]; };

let tabs = structuredClone(serializeWorkbook(emptyLedgerState(), 0, "", []));
const io = {
  async read() { return structuredClone(tabs); },
  async readRevision() { return Number(tabs.settings.find((r) => r[0] === "revision")?.[1] ?? 0); },
  async write(next, prev) { const c = structuredClone(next); for (const k of Object.keys(TABS)) while (c[k].length < (prev[k] ?? 0)) c[k].push(TABS[k].headers.map(() => "")); tabs = c; },
};
await mutateLedger(io, "user-a", "setup-0001", { type: "onboarding.complete", input: { name: "BCA", kind: "bank", balance: 100000 } });
let preview = null;
const calls = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.route("**/api/ledger/statement", async (route) => {
  calls.push("POST /statement");
  const body = JSON.parse(route.request().postData());
  const { state } = await readLedger(io);
  const parsed = await parseStatement(Buffer.from(body.base64, "base64"), body.filename, 1_000_000_000_000);
  const seen = existingStatementKeys(state.transactions);
  const rows = parsed.rows.map((row) => { const sig = statementKey(body.accountId, row); const duplicate = seen.has(sig); seen.add(sig); return { ...row, duplicate }; });
  preview = { ...parsed, id: randomUUID(), accountId: body.accountId, rows };
  await route.fulfill({ json: preview });
});
await page.route("**/api/ledger", async (route) => {
  const r = route.request();
  try {
    let snap;
    if (r.method() === "GET") snap = await readLedger(io);
    else {
      const command = JSON.parse(r.postData());
      calls.push(`POST ${command.type}`);
      snap = await mutateLedger(io, "user-a", r.headers()["idempotency-key"], command, undefined, {
        takeStatementPreview: (id) => preview?.id === id ? preview : null, clearStatementPreview: () => { preview = null; },
      });
    }
    await route.fulfill({ json: { ...snap, identity: "connected", spaceId: "personal" } });
  } catch (e) { await route.fulfill({ status: e.status ?? 500, json: { code: e.message } }); }
});

const csv = Buffer.from([
  "date,description,amount,category,currency",
  `${new Date().toISOString().slice(0, 10)},Synthetic refund,12000,Other,IDR`,
  `${new Date().toISOString().slice(0, 10)},Synthetic statement lunch,-3000,Food,IDR`,
  "2026-02-30,Invalid date,100,,IDR",
].join("\n"));
async function chooseFile() {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: w("demo.statement.choose") }).click();
  await (await chooser).setFiles({ name: "statement.csv", mimeType: "text/csv", buffer: csv });
}

await page.goto(process.env.ZIPPP_WEB_URL ?? "http://localhost:8096/demo", { waitUntil: "load", timeout: 180000 });
await page.getByRole("button", { name: "View all" }).click({ timeout: 180000 });
await page.getByRole("button", { name: w("demo.statement.open") }).click();
await chooseFile();
await page.getByText(w("demo.statement.review")).waitFor();
await page.getByText(w("demo.statement.invalid").replace("{rows}", "3")).waitFor();
await page.getByRole("checkbox", { name: /Synthetic refund/ }).click();
await page.getByRole("checkbox", { name: /Synthetic statement lunch/ }).click();
await page.screenshot({ path: "/tmp/zippp-e2e-statement.png" });
await page.getByRole("button", { name: w("demo.statement.confirm").replace("{count}", "2") }).click();
await page.getByText(w("demo.statement.saved")).waitFor();
const after = await readLedger(io);
assert.equal(after.state.transactions.length, 2);
assert.equal(after.state.accounts[0].balance, 100000 + 12000 - 3000);
await page.getByText("Synthetic refund").first().waitFor();

// The same file again: every row is already in the Sheet, nothing can be imported.
await page.getByRole("button", { name: w("demo.statement.open") }).click().catch(() => {});
await chooseFile();
await page.getByText(w("demo.statement.empty")).waitFor();
assert.equal(await page.getByRole("checkbox").count(), 0);

console.log("calls:", calls.join(" | "));
console.log("errors:", JSON.stringify(errors));
assert.deepEqual(errors, []);
await browser.close();
console.log("statement flow ok");
