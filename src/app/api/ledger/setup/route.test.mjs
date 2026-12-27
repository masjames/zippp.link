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
    return id ? { user: { userId: id, source: "web" } } : { user: null, error: "UNAUTHORIZED" };
  },
} });
mock.module("@/lib/google/sheets", { namedExports: {
  SheetsAuthError,
  async findZippSpreadsheets(owner, options) { assert.equal(options.ownedOnly, true); return run.drive[owner] ?? []; },
} });
mock.module("@/lib/ledger/google-io", { namedExports: {
  googleLedgerIO: (owner, id) => ({ owner, id }),
  async createLedgerWorkbook(owner, title, initial) {
    run.creates.push([owner, title]);
    if (run.createError) throw run.createError;
    assert.equal(initial.accounts.length, 1);
    return { spreadsheetId: `new-${run.creates.length}`, title };
  },
} });
mock.module("@/lib/ledger/connected", { namedExports: {
  async readLedger(io) { if (!run.ledgers.has(io.id)) throw new run.FormatError("Settings", 1); return {}; },
} });
const dir = await mkdtemp(path.join(tmpdir(), "zippp-ledger-setup-"));
process.env.ZIPPP_DATA_DIR = dir; process.env.ZIPPP_CONNECTED_LEDGER = "1";
delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.BLOB_READ_WRITE_TOKEN;
const { LedgerFormatError } = await import("../../../../lib/ledger/sheet-format.ts");
const store = await import("../../../../lib/ledger/connection-store.ts");
const { GET, POST } = await import("./route.ts");
const req = (user, body) => new Request("http://127.0.0.1/api/ledger/setup", { method: body ? "POST" : "GET",
  headers: { ...(user ? { "x-test-user": user } : {}), "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });

test("setup lists only owned readable ledgers, attaches explicitly, never replaces", async (t) => {
  t.after(() => rm(dir, { recursive: true, force: true }));
  run = { creates: [], FormatError: LedgerFormatError, ledgers: new Set(["led-a"]),
    drive: { a: [{ id: "led-a", name: "[zippp] Money" }, { id: "spend-a", name: "[zippp] My spending" }], b: [{ id: "led-b", name: "[zippp] B" }] } };
  assert.equal((await GET(req(""))).status, 401);
  assert.deepEqual((await (await GET(req("a"))).json()).candidates, [{ id: "led-a", name: "[zippp] Money" }]);
  assert.equal((await POST(req("a", { action: "attach", spreadsheetId: "led-b" }))).status, 404);
  assert.equal((await POST(req("a", { action: "attach", spreadsheetId: "spend-a" }))).status, 422);
  assert.equal((await POST(req("a", { action: "attach", spreadsheetId: "led-a" }))).status, 200);
  assert.equal((await store.loadLedgerConnection("a")).spreadsheetId, "led-a");
  assert.equal((await POST(req("a", { action: "create", title: "Other" }))).status, 409);
  assert.equal(run.creates.length, 0);
});

test("create happens once per explicit request; an uncertain create never repeats", async () => {
  run.createError = new Error("timeout");
  const first = await POST(req("b", { action: "create", title: "Money" }));
  assert.equal((await first.json()).code, "SHEET_CREATE_UNCONFIRMED");
  assert.equal((await (await POST(req("b", { action: "create", title: "Money" }))).json()).code, "SHEET_CREATE_UNCONFIRMED");
  assert.equal(run.creates.length, 1);
  run.createError = null;
  const ok = await POST(req("b", { action: "create", title: "Fresh" }));
  assert.equal(ok.status, 201);
  assert.equal((await ok.json()).title, "[zippp] Fresh");
  assert.equal((await POST(req("b", { action: "create", title: "Fresh" }))).status, 409);
  assert.equal(run.creates.length, 2);
  assert.equal((await POST(req("b", { action: "create", title: " " }))).status, 400);
});

test("a create whose reply was lost attaches the workbook already in Drive; a taken name is refused", async () => {
  run.createError = null;
  run.drive.c = [{ id: "made-earlier", name: "[zippp] Money" }];
  run.ledgers.add("made-earlier");
  const attached = await POST(req("c", { action: "create", title: "Money" }));
  assert.equal(attached.status, 200);
  assert.equal((await store.loadLedgerConnection("c")).spreadsheetId, "made-earlier");
  run.drive.d = [{ id: "not-a-ledger", name: "[zippp] Money" }];
  assert.equal((await (await POST(req("d", { action: "create", title: "Money" }))).json()).code, "SHEET_NAME_IN_USE");
  const before = run.creates.length;
  process.env.VERCEL = "1";
  try { assert.equal((await (await POST(req("e", { action: "create", title: "Money" }))).json()).code, "SHEET_CREATE_UNAVAILABLE"); }
  finally { delete process.env.VERCEL; }
  assert.equal(run.creates.length, before, "no Google create in any of these cases");
});
