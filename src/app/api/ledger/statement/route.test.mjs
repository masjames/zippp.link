import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { mock, test } from "node:test";

registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "next/server" ? `${specifier}.js` : specifier, context);
} });
let run;
class SheetsAuthError extends Error {}
mock.module("@/lib/auth/request-user", { namedExports: {
  resolveRequestUser: async (req) => {
    const id = req.headers.get("x-test-user");
    return id ? { user: { userId: id, email: null, admin: false, source: "mobile" } } : { user: null, error: "UNAUTHORIZED" };
  },
} });
mock.module("@/lib/google/sheets", { namedExports: {
  SheetsAuthError,
  async googleUserFetch(url, init = {}) {
    const u = new URL(url);
    const sheet = decodeURIComponent(u.pathname.split("/")[3]).split(":")[0];
    run.calls.push({ user: init.userId, sheet, method: init.method ?? "GET", path: u.pathname });
    if (run.authError) throw new SheetsAuthError("expired");
    const book = run.books[sheet];
    if (!book || book.owner !== init.userId) throw new Error("404");
    if (u.pathname.endsWith(":batchGet")) return { valueRanges: u.searchParams.getAll("ranges").map((r) => ({ values: book.tabs[r.replace(/^'|'$/g, "")] ?? [] })) };
    if (u.pathname.endsWith(":batchUpdate")) {
      const body = JSON.parse(init.body);
      run.valueInputOptions.push(body.valueInputOption);
      for (const d of body.data) book.tabs[d.range.split("!")[0].replace(/^'|'$/g, "")] = d.values;
      return {};
    }
    const settings = book.tabs.Settings ?? [];
    return { values: settings.slice(0, 3) };
  },
} });
const dir = await mkdtemp(path.join(tmpdir(), "zippp-ledger-statement-"));
process.env.ZIPPP_DATA_DIR = dir;
delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.BLOB_READ_WRITE_TOKEN;
const { serializeWorkbook, emptyLedgerState, TABS } = await import("../../../../lib/ledger/sheet-format.ts");
const store = await import("../../../../lib/ledger/connection-store.ts");
const ledger = await import("../route.ts");
const { POST: preview } = await import("./route.ts");

function emptyBook(owner) {
  const wb = serializeWorkbook(emptyLedgerState(), 0, "", []);
  return { owner, tabs: Object.fromEntries(Object.entries(wb).map(([k, v]) => [TABS[k].name, v])) };
}
let keyN = 0;
const json = (url, user, body, key) => new Request(`http://127.0.0.1${url}`, {
  method: "POST", body: JSON.stringify(body),
  headers: { ...(user ? { "x-test-user": user } : {}), "Content-Type": "application/json", "Idempotency-Key": key ?? `idem-key-${String(++keyN).padStart(4, "0")}` },
});
const command = async (user, body, key) => { const res = await ledger.POST(json("/api/ledger", user, body, key)); return { status: res.status, body: await res.json() }; };
const read = async (user) => (await ledger.GET(new Request("http://127.0.0.1/api/ledger", { headers: { "x-test-user": user } }))).json();
const upload = async (user, content, accountId, filename = "statement.csv") => {
  const res = await preview(json("/api/ledger/statement", user, { filename, base64: Buffer.from(content).toString("base64"), accountId }));
  return { status: res.status, body: await res.json() };
};
const csv = [
  "date,description,amount,category,currency",
  "2026-11-22,Synthetic refund,12000,Other,IDR",
  "2026-11-22,Synthetic statement lunch,-3000,Food,IDR",
  "2026-11-22,Synthetic statement lunch,-3000,Food,IDR",
  "2026-02-30,Invalid date,100,,IDR",
].join("\n");
const importRows = (previewId, selected) => ({ type: "statement.import", input: { previewId, selected } });

test("statement import over the connected Sheet: preview, review, import once, duplicates, isolation", async (t) => {
  t.after(() => rm(dir, { recursive: true, force: true }));
  run = { calls: [], valueInputOptions: [], books: { "sheet-a": emptyBook("user-a"), "sheet-b": emptyBook("user-b") } };
  process.env.ZIPPP_CONNECTED_LEDGER = "1";
  await store.saveLedgerConnection({ userId: "user-a", spreadsheetId: "sheet-a", title: "[zippp] A" });
  await store.saveLedgerConnection({ userId: "user-b", spreadsheetId: "sheet-b", title: "[zippp] B" });
  const setup = await command("user-a", { type: "onboarding.complete", input: { name: "BCA", kind: "bank", balance: 100000 } });
  assert.equal(setup.status, 200);
  const accountId = setup.body.state.accounts[0].id;
  await command("user-b", { type: "onboarding.complete", input: { name: "Wallet", kind: "wallet", balance: 0 } });

  assert.equal((await upload(null, csv, accountId)).status, 401);
  assert.equal((await upload("user-a", csv, accountId, "statement.pdf")).status, 400);
  assert.equal((await upload("user-a", csv, "not-an-account")).status, 404);
  assert.equal((await upload("user-b", csv, accountId)).status, 404, "another user's account id is unknown in their own Sheet");

  const writesBefore = run.valueInputOptions.length;
  const first = await upload("user-a", csv, accountId);
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.rows.map(({ kind, amount, duplicate }) => ({ kind, amount, duplicate })), [
    { kind: "income", amount: 12000, duplicate: false },
    { kind: "expense", amount: 3000, duplicate: false },
    { kind: "expense", amount: 3000, duplicate: true },
  ]);
  assert.deepEqual(first.body.invalidRows, [4]);
  assert.equal(run.valueInputOptions.length, writesBefore, "a preview never writes to the Sheet");

  assert.equal((await command("user-b", importRows(first.body.id, [1, 2]))).status, 409, "previews are per user");
  for (const selected of [[], [1, 1], [1, 3], [4]]) assert.equal((await command("user-a", importRows(first.body.id, selected))).status, 400);
  const imported = await command("user-a", importRows(first.body.id, [1, 2]));
  assert.equal(imported.status, 200);
  assert.equal(imported.body.state.transactions.length, 2);
  assert.equal(imported.body.state.accounts[0].balance, 100000 + 12000 - 3000);
  assert.ok(run.valueInputOptions.every((v) => v === "RAW"));
  assert.equal((await command("user-a", importRows(first.body.id, [1, 2]))).status, 409, "a used preview cannot import again");
  assert.equal((await read("user-a")).state.transactions.length, 2, "rows came back from the Sheet");
  assert.equal((await read("user-b")).state.transactions.length, 0);

  const again = await upload("user-a", csv, accountId);
  assert.deepEqual(again.body.rows.map((row) => row.duplicate), [true, true, true]);
  const stale = await upload("user-a", csv, accountId);
  assert.equal((await command("user-a", importRows(again.body.id, [1]))).status, 409, "a newer preview replaces the old one");
  assert.equal((await command("user-a", importRows(stale.body.id, [1]))).status, 400, "duplicates cannot be selected");
});
