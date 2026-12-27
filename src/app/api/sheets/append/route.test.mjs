import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { mock, test } from "node:test";
import { PERSONAL_EXPENSE_HEADERS, buildDefaultMap } from "../../../../lib/google/templates.ts";

registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "next/server" ? `${specifier}.js` : specifier, context);
} });

let run;
class SheetsAuthError extends Error {}
class SheetsApiError extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
mock.module("@/lib/auth/request-user", { namedExports: {
  resolveRequestUser: async req => {
    const id = req.headers.get("x-test-user");
    return id ? { user: { userId: id, email: null, admin: false, source: "mobile" } } : { user: null, error: "UNAUTHORIZED" };
  },
} });
mock.module("@/lib/billing/ledger", { namedExports: {
  balance: async () => ({ credits: 10 }), refundScan: async () => {}, spend: async () => "ok",
} });
mock.module("@/lib/billing/config", { namedExports: { LOW_CREDITS_WARN: 0 } });
mock.module("@/lib/billing/plan", { namedExports: { getPlanUsage: async () => null, recordCapture: async () => null } });
mock.module("@/lib/billing/redis", { namedExports: { billingConfigured: () => false, command: async () => null } });
mock.module("@/lib/mobile/scan-store", { namedExports: { hasScanOwner: async (user, id) => run.issued.has(`${user}:${id}`) } });
mock.module("@/lib/telegram/alerts", { namedExports: { sendLowCreditAlert: async () => {} } });
mock.module("@/lib/google/workspace-store", { namedExports: {
  loadWorkspaceForUser: async user => run.workspaces.get(user) ?? null,
} });
mock.module("@/lib/google/sheets", { namedExports: {
  SheetsAuthError, SheetsApiError,
  async googleUserFetch(url, init) {
    const id = decodeURIComponent(new URL(url).pathname.split("/").pop());
    const f = run.drive.get(id);
    if (!f || f.owner !== init.userId) throw new Error("404");
    return { id, webViewLink: `https://drive.test/${id}`, appProperties: { zipppReceiptId: f.rid }, ownedByMe: true, trashed: false };
  },
  async readColumnValues(id, tab, index, user) {
    run.events.push(["read", id, user]);
    if (run.readError) throw run.readError;
    const sheet = run.sheets.get(id);
    return [PERSONAL_EXPENSE_HEADERS[index], ...sheet.map(row => String(row[index] ?? ""))];
  },
  async appendRows(id, tab, rows, user) {
    run.events.push(["append", id, user]);
    if (run.gate) await run.gate;
    run.sheets.get(id).push(...rows);
    if (run.loseResponse) { run.loseResponse = false; throw new Error("socket closed after write"); }
    return { updatedRows: rows.length, updatedRange: null };
  },
} });
const { POST } = await import("./route.ts");

function workspace(user, id) {
  const headers = [...PERSONAL_EXPENSE_HEADERS];
  const { column_map, constants } = buildDefaultMap("personal-expense", headers);
  return { google_user_id: user, spreadsheet_id: id, spreadsheet_title: `[zippp] ${user}`, sheet_tab: "Sheet1",
    template_id: "personal-expense", column_map, constants, staff_names: [], outlets: [], default_outlet: null, headers };
}
function setup() {
  run = { drive: new Map(), events: [], issued: new Set(), sheets: new Map([["sheet-a", []], ["sheet-b", []]]),
    workspaces: new Map([["test-a", workspace("test-a", "sheet-a")], ["test-b", workspace("test-b", "sheet-b")]]) };
}
function issue(user) { const id = randomUUID(); run.issued.add(`${user}:${id}`); return id; }
function request(user, scanId, extra = {}) {
  return new Request("http://127.0.0.1/api/sheets/append", {
    method: "POST", headers: { "x-test-user": user, "Content-Type": "application/json" },
    body: JSON.stringify({ ...extra, scanId, payment: "Cash", receipt: { merchant: "Synthetic Kopi", date: "2026-11-23", currency: "IDR", category: "Food",
      line_items: [{ description: "Coffee", qty: 1, unit_price: 25000, amount: 25000 }], subtotal: 25000, tax: null, total: 25000 } }),
  });
}

test("retry after a lost response finds the Receipt ID in the Sheet and writes nothing", async () => {
  setup();
  const id = issue("test-a");
  run.loseResponse = true;
  assert.equal((await POST(request("test-a", id))).status, 500);
  assert.equal(run.sheets.get("sheet-a").length, 1);
  const retry = await POST(request("test-a", id));
  const body = await retry.json();
  assert.equal(retry.status, 200);
  assert.equal(body.duplicate, true);
  assert.equal(body.rows_written, 0);
  assert.equal(run.sheets.get("sheet-a").length, 1);
});

test("concurrent identical submissions append exactly once", async () => {
  setup();
  const id = issue("test-a");
  let release;
  run.gate = new Promise(r => { release = r; });
  const first = POST(request("test-a", id));
  await new Promise(r => setTimeout(r, 10));
  const second = await POST(request("test-a", id));
  assert.equal(second.status, 409);
  assert.equal((await second.json()).code, "APPEND_IN_PROGRESS");
  release();
  assert.equal((await first).status, 200);
  run.gate = null;
  assert.equal((await (await POST(request("test-a", id))).json()).duplicate, true);
  assert.equal(run.sheets.get("sheet-a").length, 1);
});

test("unreadable ledger never appends blindly", async () => {
  setup();
  run.readError = new Error("Sheets 503");
  const res = await POST(request("test-a", issue("test-a")));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).code, "APPEND_UNCONFIRMED");
  run.readError = new SheetsAuthError("expired");
  assert.equal((await (await POST(request("test-a", issue("test-a")))).json()).code, "GOOGLE_RECONSENT");
  assert.equal(run.events.filter(e => e[0] === "append").length, 0);
});

test("users only read and write their own Sheet; foreign scan ids are refused", async () => {
  setup();
  const idA = issue("test-a");
  assert.equal((await POST(request("test-b", idA))).status, 400);
  assert.equal((await POST(request("test-a", idA))).status, 200);
  assert.equal((await POST(request("test-b", issue("test-b")))).status, 200);
  assert.ok(run.events.every(([, sheet, user]) => sheet === (user === "test-a" ? "sheet-a" : "sheet-b")));
  assert.equal(run.sheets.get("sheet-a").length, 1);
  assert.equal(run.sheets.get("sheet-b").length, 1);
  assert.equal((await POST(request("", idA))).status, 401);
});

test("photo link is written only for the caller's Drive file for this receipt", async () => {
  setup();
  const id = issue("test-a");
  run.drive.set("fileAAAAAAAAAA", { owner: "test-a", rid: id });
  run.drive.set("fileBBBBBBBBBB", { owner: "test-b", rid: id });
  assert.equal((await POST(request("test-a", id, { photoFileId: "fileBBBBBBBBBB" }))).status, 503);
  const other = issue("test-a");
  run.drive.set("fileOTHERRRRRR", { owner: "test-a", rid: other });
  assert.equal((await (await POST(request("test-a", id, { photoFileId: "fileOTHERRRRRR" }))).json()).code, "PHOTO_INVALID");
  assert.equal(run.sheets.get("sheet-a").length, 0);
  assert.equal((await POST(request("test-a", id, { photoFileId: "fileAAAAAAAAAA" }))).status, 200);
  const photoIdx = PERSONAL_EXPENSE_HEADERS.indexOf("Photo");
  assert.equal(run.sheets.get("sheet-a")[0][photoIdx], "https://drive.test/fileAAAAAAAAAA");
});
