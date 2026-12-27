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
    if (u.hostname === "www.googleapis.com") {
      // Drive file version: moves on every edit, like Google's.
      const file = decodeURIComponent(u.pathname.split("/")[4]);
      run.calls.push({ user: init.userId, sheet: file, method: "GET", path: u.pathname });
      if (run.authError) throw new SheetsAuthError("expired");
      const book = run.books[file];
      if (!book || book.owner !== init.userId) throw new Error("404");
      return { version: String(book.version) };
    }
    const sheet = decodeURIComponent(u.pathname.split("/")[3]).split(":")[0];
    run.calls.push({ user: init.userId, sheet, method: init.method ?? "GET", path: u.pathname });
    if (run.authError) throw new SheetsAuthError("expired");
    const book = run.books[sheet];
    if (!book || book.owner !== init.userId) throw new Error("404");
    if (u.pathname.endsWith(":batchGet")) return { valueRanges: u.searchParams.getAll("ranges").map((r) => ({ values: book.tabs[r.replace(/^'|'$/g, "")] ?? [] })) };
    if (u.pathname.endsWith(":batchUpdate")) {
      const body = JSON.parse(init.body);
      run.valueInputOptions.push(body.valueInputOption);
      book.version++;
      for (const d of body.data) book.tabs[d.range.split("!")[0].replace(/^'|'$/g, "")] = d.values;
      return {};
    }
    const settings = book.tabs.Settings ?? [];
    return { values: settings.slice(0, 3) };
  },
} });
const dir = await mkdtemp(path.join(tmpdir(), "zippp-ledger-route-"));
process.env.ZIPPP_DATA_DIR = dir;
delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.BLOB_READ_WRITE_TOKEN;
const { serializeWorkbook, emptyLedgerState, TABS } = await import("../../../lib/ledger/sheet-format.ts");
const store = await import("../../../lib/ledger/connection-store.ts");
const { GET, POST } = await import("./route.ts");

function emptyBook(owner) {
  const wb = serializeWorkbook(emptyLedgerState(), 0, "", []);
  return { owner, version: 1, tabs: Object.fromEntries(Object.entries(wb).map(([k, v]) => [TABS[k].name, v])) };
}
const req = (user, body, key = "idem-key-0001") => new Request("http://127.0.0.1/api/ledger", {
  method: body ? "POST" : "GET",
  headers: { ...(user ? { "x-test-user": user } : {}), "Content-Type": "application/json", "Idempotency-Key": key },
  ...(body ? { body: JSON.stringify(body) } : {}),
});

test("ledger API: dark by default, auth, per-user Sheet, RAW writes, reconsent", async (t) => {
  t.after(() => rm(dir, { recursive: true, force: true }));
  run = { calls: [], valueInputOptions: [], books: { "sheet-a": emptyBook("user-a"), "sheet-b": emptyBook("user-b") } };
  delete process.env.ZIPPP_CONNECTED_LEDGER;
  assert.equal((await GET(req("user-a"))).status, 404);
  process.env.ZIPPP_CONNECTED_LEDGER = "1";
  assert.equal((await GET(req(""))).status, 401);
  assert.equal((await (await GET(req("user-a"))).json()).code, "NO_LEDGER");
  await store.saveLedgerConnection({ userId: "user-a", spreadsheetId: "sheet-a", title: "[zippp] Money A" });
  await store.saveLedgerConnection({ userId: "user-b", spreadsheetId: "sheet-b", title: "[zippp] Money B" });

  const created = await POST(req("user-a", { type: "onboarding.complete", input: { name: "=HYPERLINK(1)", kind: "bank", balance: 1000 } }));
  const body = await created.json();
  assert.equal(created.status, 200);
  assert.equal(body.revision, 1);
  assert.deepEqual(run.valueInputOptions, ["RAW"]);
  assert.equal(run.books["sheet-a"].tabs.Accounts[1][1], "=HYPERLINK(1)");
  assert.equal(run.books["sheet-b"].tabs.Accounts.length, 1);

  const transaction = await POST(req("user-a", { type: "transaction.create", input: {
    title: "Connected manual expense", amount: 100, date: "2024-02-28", accountId: body.state.accounts[0].id,
    category: "Food", kind: "expense",
  } }, "idem-key-0003"));
  assert.equal(transaction.status, 200);
  const transactionBody = await transaction.json();
  const tx = transactionBody.state.transactions[0];
  const batchWrites = () => run.calls.filter((call) => call.method === "POST" && call.path.endsWith(":batchUpdate")).length;
  const writesBeforeGatedCommands = batchWrites();
  const cashAdjustment = await POST(req("user-a", { type: "cash.adjust", input: {
    accountId: body.state.accounts[0].id, expectedBalance: 1000, countedBalance: 1500,
  } }, "idem-key-0006"));
  assert.equal(cashAdjustment.status, 400);
  assert.equal((await cashAdjustment.json()).code, "UNKNOWN_COMMAND");
  const rename = await POST(req("user-a", { type: "account.rename", input: {
    accountId: body.state.accounts[0].id, expectedName: body.state.accounts[0].name, name: "Renamed connected account",
  } }, "idem-key-0004"));
  assert.equal(rename.status, 400);
  assert.equal((await rename.json()).code, "UNKNOWN_COMMAND");
  const dateCorrection = await POST(req("user-a", { type: "transaction.edit", transactionId: tx.id, input: {
    version: tx.version ?? 0, title: tx.title, category: tx.category, amount: tx.amount,
    accountId: tx.accountId, date: "2024-02-29",
  } }, "idem-key-0005"));
  assert.equal(dateCorrection.status, 409);
  assert.equal((await dateCorrection.json()).code, "TRANSACTION_DATE_UNSUPPORTED");
  assert.equal(batchWrites(), writesBeforeGatedCommands, "new local-only commands fail before any connected Sheet write");

  const b = await (await GET(req("user-b"))).json();
  assert.equal(b.state.accounts.length, 0);
  assert.ok(run.calls.every((c) => c.sheet === (c.user === "user-a" ? "sheet-a" : "sheet-b")));
  // Unchanged Sheet: a load reuses the copy read at this Drive version (one small Drive call, no batchGet).
  await GET(req("user-b"));
  const reads = run.calls.length;
  await GET(req("user-b"));
  assert.deepEqual(run.calls.slice(reads).map((c) => c.path.includes("batchGet")), [false]);

  assert.equal((await POST(req("user-a", { type: "receipt.mock", input: { accountId: body.state.accounts[0].id } }, "idem-key-0002"))).status, 400);
  run.books["sheet-a"].tabs.Accounts[1][3] = "not a number";
  run.books["sheet-a"].version++; // A manual edit in Sheets moves the Drive version.
  const unreadable = await (await GET(req("user-a"))).json();
  assert.deepEqual([unreadable.code, unreadable.tab, unreadable.row], ["LEDGER_UNREADABLE", "Accounts", 2]);
  run.authError = true;
  assert.equal((await (await GET(req("user-a"))).json()).code, "GOOGLE_RECONSENT");
});
