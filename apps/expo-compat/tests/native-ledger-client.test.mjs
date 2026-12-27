import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { createNativeAccountClient } from "../src/native-account-client.ts";

const session = { bearer: "synthetic-ledger-session", deviceId: "fixture-device-a", expiresAt: 200 };
const memory = initial => { let v = initial; return { read: async () => v, write: async x => { v = x; }, remove: async () => { v = null; }, peek: () => v }; };
const readBody = async req => { const c = []; for await (const x of req) c.push(x); return c.length ? JSON.parse(Buffer.concat(c)) : null; };

async function fixture(t) {
  const state = { rows: [], issued: 0, dropNextResponse: false, workspace: true, summaryCode: null, calls: [] };
  const server = createServer(async (req, res) => {
    const json = (status, body) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
    state.calls.push(`${req.method} ${req.url.split("?")[0]}`);
    if (req.headers.authorization !== `Bearer ${session.bearer}`) return json(401, { ok: false, code: "DEVICE_REVOKED" });
    if (req.url === "/api/auth/mobile/me") return json(200, { ok: true, device_id: session.deviceId,
      workspace: state.workspace ? { ready: true, spreadsheet_title: "[zippp] Synthetic" } : null });
    if (req.url.startsWith("/api/cashflow/legacy-summary")) {
      const q = new URL(req.url, "http://x").searchParams;
      assert.equal(q.get("timeZone"), "Asia/Jakarta");
      if (state.summaryCode) return json(state.summaryCode[0], { ok: false, code: state.summaryCode[1] });
      const total = String(state.rows.reduce((s, r) => s + r.receipt.total, 0));
      return json(200, { ok: true, summary: { today: "2026-11-23", weekStart: "2026-11-23", partial: false,
        todayTotals: [{ currency: "IDR", minor: total }], weekTotals: [{ currency: "IDR", minor: total }],
        latest: state.rows.map(r => ({ receiptId: r.scanId, occurredOn: r.receipt.date, amount: { currency: "IDR", minor: String(r.receipt.total) } })) },
        freshness: { lastSyncedAt: "2026-11-23T10:00:00.000Z", stale: q.get("refresh") !== "1" && state.stale === true, source: "sheet" } });
    }
    if (req.url === "/api/scan/manual") { state.issued += 1; return json(200, { ok: true, scanId: `00000000-0000-4000-8000-00000000000${state.issued}` }); }
    if (req.url === "/api/sheets/append") {
      const body = await readBody(req);
      if (!state.workspace) return json(400, { ok: false, code: "NO_WORKSPACE" });
      const dup = state.rows.some(r => r.scanId === body.scanId);
      if (!dup) state.rows.push(body);
      if (state.dropNextResponse) { state.dropNextResponse = false; return req.socket.destroy(); }
      return json(200, { ok: true, scanId: body.scanId, duplicate: dup });
    }
    if (req.url.startsWith("/api/receipts/file")) {
      const c = []; for await (const x of req) c.push(x);
      const bytes = Buffer.concat(c);
      assert.equal(req.headers["content-type"], "image/jpeg");
      assert.equal(bytes[0], 0xff);
      const receiptId = new URL(req.url, "http://x").searchParams.get("receiptId");
      state.uploads.push({ receiptId, size: bytes.length });
      return json(200, { ok: true, fileId: `fixture-photo-file-${state.uploads.length}` });
    }
    if (req.url === "/api/sheets/disconnect") { state.workspace = false; return json(200, { ok: true, disconnected: true }); }
    return json(404, { ok: false });
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  t.after(() => new Promise(r => server.close(r)));
  const storage = memory(JSON.stringify(session)), pending = memory(null);
  const client = createNativeAccountClient(storage, "android", `http://127.0.0.1:${server.address().port}`, fetch, () => 100, undefined, pending);
  return { state, client, storage, pending };
}
const expense = { amount: 25000, merchant: "Synthetic Kopi", date: "2026-11-23" };

test("records an expense, then summary reflects it with freshness", async t => {
  const { state, client, pending } = await fixture(t);
  assert.deepEqual(await client.recordExpense(expense), { duplicate: false });
  assert.equal(pending.peek(), null);
  const s = await client.summary("Asia/Jakarta");
  assert.deepEqual(s.todayTotals, [{ currency: "IDR", minor: "25000" }]);
  assert.equal(s.latest.length, 1);
  assert.equal(s.stale, false);
  assert.equal(state.rows[0].receipt.line_items[0].description, null);
  assert.equal(state.rows[0].receipt.category, null);
});

test("lost response keeps the scan id and the retry reuses it without a second row", async t => {
  const { state, client, pending } = await fixture(t);
  state.dropNextResponse = true;
  await assert.rejects(client.recordExpense(expense), { reason: "expenseUnconfirmed" });
  assert.ok(pending.peek());
  assert.deepEqual(await client.recordExpense(expense), { duplicate: true });
  assert.equal(state.issued, 1);
  assert.equal(state.rows.length, 1);
  assert.equal(pending.peek(), null);
});

test("a different expense never reuses a pending scan id", async t => {
  const { state, client } = await fixture(t);
  state.dropNextResponse = true;
  await assert.rejects(client.recordExpense(expense));
  await client.recordExpense({ ...expense, amount: 9000 });
  assert.equal(state.issued, 2);
  assert.equal(state.rows.length, 2);
});

test("invalid amounts and dates fail before any request", async t => {
  const { state, client } = await fixture(t);
  for (const bad of [{ ...expense, amount: 0 }, { ...expense, amount: 1.5 }, { ...expense, date: "23/11/2026" }]) {
    await assert.rejects(client.recordExpense(bad), { reason: "expenseInvalid" });
  }
  assert.deepEqual(state.calls, []);
});

test("summary maps reconsent, no workspace and revoked session safely", async t => {
  const { state, client, storage } = await fixture(t);
  state.summaryCode = [401, "GOOGLE_RECONSENT"];
  await assert.rejects(client.summary("Asia/Jakarta"), { reason: "reconsent" });
  assert.ok(storage.peek());
  state.summaryCode = [404, "NO_WORKSPACE"];
  await assert.rejects(client.summary("Asia/Jakarta"), { reason: "noWorkspace" });
  state.summaryCode = [401, "DEVICE_REVOKED"];
  await assert.rejects(client.summary("Asia/Jakarta"), { reason: "session" });
  assert.equal(storage.peek(), null);
});

test("disconnect unlinks the Sheet and the account reloads without a workspace", async t => {
  const { state, client } = await fixture(t);
  const account = await client.disconnectSheet();
  assert.equal(account.workspaceTitle, null);
  assert.equal(state.workspace, false);
  await assert.rejects(client.recordExpense(expense), { reason: "noWorkspace" });
});

test("photo uploads once under the expense scan id and is linked on the append", async t => {
  const { state, client } = await fixture(t);
  state.uploads = [];
  const photo = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9]);
  state.dropNextResponse = true;
  await assert.rejects(client.recordExpense({ ...expense, photo }), { reason: "expenseUnconfirmed" });
  assert.deepEqual(await client.recordExpense({ ...expense, photo }), { duplicate: true });
  assert.equal(state.uploads.length, 1);
  assert.equal(state.uploads[0].receiptId, state.rows[0].scanId);
  assert.equal(state.rows[0].photoFileId, "fixture-photo-file-1");
  await assert.rejects(client.recordExpense({ ...expense, photo: new Uint8Array([1, 2, 3, 4]) }), { reason: "photoInvalid" });
});
