import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { mock, test } from "node:test";

registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "next/server" ? `${specifier}.js` : specifier, context);
} });

let run;
class SheetsAuthError extends Error {}
mock.module("@/lib/auth/request-user", { namedExports: {
  resolveRequestUser: async req => {
    const id = req.headers.get("x-test-user");
    return id ? { user: { userId: id, email: null, admin: false, source: "mobile" } } : { user: null, error: "UNAUTHORIZED" };
  },
} });
mock.module("@/lib/billing/redis", { namedExports: { billingConfigured: () => false, command: async () => null } });
mock.module("@/lib/google/workspace-store", { namedExports: { loadWorkspaceForUser: async user => run.workspaces[user] ?? null } });
mock.module("@/lib/google/sheets", { namedExports: {
  SheetsAuthError,
  async readSheetValues(id, tab, user) {
    run.reads.push([id, user]);
    if (run.error) throw run.error;
    return run.sheets[id];
  },
} });
const { GET } = await import("./route.ts");
const cache = await import("../../../../lib/google/ledger-cache.ts");

const map = { date: "Date", total: "Total", currency: "Currency", receipt_id: "Receipt ID" };
const headers = ["Date", "Total", "Currency", "Receipt ID"];
const ws = (user, id) => ({ google_user_id: user, spreadsheet_id: id, sheet_tab: "Sheet1", template_id: "personal-expense", column_map: map });
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
function setup() {
  run = { reads: [], workspaces: { "test-a": ws("test-a", "sheet-a"), "test-b": ws("test-b", "sheet-b") },
    sheets: { "sheet-a": [headers, [today, 25000, "IDR", "r-a"]], "sheet-b": [headers, [today, 99000, "IDR", "r-b"]] } };
  const mem = new Map();
  cache.setLedgerCacheStore({ get: async k => mem.get(k) ?? null, set: async (k, v) => { mem.set(k, v); }, del: async k => { mem.delete(k); } });
}
const get = (user, extra = "") => GET(new Request(`http://127.0.0.1/api/cashflow/legacy-summary?timeZone=Asia%2FJakarta${extra}`, { headers: user ? { "x-test-user": user } : {} }));

test("mobile summary reads own Sheet, then serves fresh cache, and refresh rereads", async () => {
  setup();
  const first = await (await get("test-a")).json();
  assert.equal(first.freshness.source, "sheet");
  assert.deepEqual(first.summary.todayTotals, [{ currency: "IDR", minor: "25000" }]);
  const second = await (await get("test-a")).json();
  assert.equal(second.freshness.source, "cache");
  assert.equal(run.reads.length, 1);
  await get("test-a", "&refresh=1");
  assert.equal(run.reads.length, 2);
});

test("invalidation after a write forces a reread with the new row", async () => {
  setup();
  await get("test-a");
  run.sheets["sheet-a"].push([today, 5000, "IDR", "r-a2"]);
  await cache.invalidateLedgerCache("test-a", "sheet-a");
  const body = await (await get("test-a")).json();
  assert.deepEqual(body.summary.todayTotals, [{ currency: "IDR", minor: "30000" }]);
});

test("Sheet outage serves last copy marked stale; no copy fails; reconsent shows nothing", async () => {
  setup();
  await get("test-a");
  run.error = new Error("Sheets 503");
  const stale = await (await get("test-a", "&refresh=1")).json();
  assert.equal(stale.freshness.stale, true);
  assert.equal((await get("test-b")).status, 503);
  run.error = new SheetsAuthError("expired");
  const res = await get("test-a", "&refresh=1");
  assert.equal(res.status, 401);
  assert.equal((await res.json()).code, "GOOGLE_RECONSENT");
});

test("cache and reads stay scoped per user", async () => {
  setup();
  await get("test-a");
  const b = await (await get("test-b")).json();
  assert.deepEqual(b.summary.todayTotals, [{ currency: "IDR", minor: "99000" }]);
  assert.deepEqual(run.reads, [["sheet-a", "test-a"], ["sheet-b", "test-b"]]);
  assert.notEqual(cache.ledgerKey("test-a", "sheet-a"), cache.ledgerKey("test-b", "sheet-a"));
  assert.equal((await get("")).status, 401);
  run.workspaces["test-c"] = ws("test-a", "sheet-a");
  assert.equal((await get("test-c")).status, 404);
});
