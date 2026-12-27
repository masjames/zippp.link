import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { createNativeAccountClient } from "../src/native-account-client.ts";

const session = { bearer: "synthetic-device-session", deviceId: "fixture-device-a", expiresAt: 200 };

async function fixture(t, overrides = {}) {
  let stored = overrides.stored ?? null;
  const state = { revoked: false, badDevice: false, unavailable: false, used: false, create: null, uncertain: false, attached: false };
  const calls = [];
  const server = createServer(async (request, response) => {
    calls.push([request.method, request.url]);
    const json = (status, body) => response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
    if (state.unavailable) return json(503, { ok: false });
    if (request.url === "/api/auth/pair/claim" && request.method === "POST") {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const body = JSON.parse(Buffer.concat(chunks));
      assert.equal(body.platform, "android");
      assert.equal(request.headers.authorization, undefined);
      if (state.used || body.pairing_code !== "ABCD1234") return json(401, { ok: false, code: "INVALID_PAIRING_CODE" });
      state.used = true;
      return json(200, { ok: true, token: session.bearer, expires_at: session.expiresAt, device: { id: session.deviceId },
        user: { credits: 99 }, workspace: { spreadsheet_name: "Not confirmed" } });
    }
    if (request.headers.authorization !== `Bearer ${session.bearer}` || state.revoked) return json(401, { ok: false, code: "DEVICE_REVOKED" });
    if (request.url === "/api/auth/mobile/me" && request.method === "GET") return json(200, {
      ok: true, device_id: state.badDevice ? "other-device-b" : session.deviceId,
      workspace: state.create || state.attached || !overrides.withoutWorkspace
        ? { ready: true, spreadsheet_title: state.create ?? "Synthetic paired workbook" }
        : null,
    });
    if (request.url === "/api/sheets/native-existing") {
      if (request.method === "GET") return json(200, { ok: true, candidates: [{ id: "fixture-owned", name: "Synthetic paired workbook" }] });
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const selected = JSON.parse(Buffer.concat(chunks));
      if (selected.spreadsheetId !== "fixture-owned") return json(404, { ok: false, code: "SHEET_NOT_FOUND" });
      state.attached = true;
      return json(200, { ok: true, workspaceTitle: "Synthetic paired workbook" });
    }
    if (request.url === "/api/sheets/native-setup" && request.method === "POST") {
      if (state.uncertain) return json(503, { ok: false, code: "SHEET_CREATE_UNCONFIRMED" });
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const body = JSON.parse(Buffer.concat(chunks));
      assert.deepEqual(body, { sheetName: "Native QA" });
      state.create = `[zippp] ${body.sheetName}`;
      return json(201, { ok: true, workspaceTitle: state.create });
    }
    if (request.url === "/api/auth/logout" && request.method === "POST") {
      state.revoked = true;
      return json(200, { ok: true });
    }
    return json(404, { ok: false });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  const createClient = (now = () => 100) => createNativeAccountClient({
    read: async () => stored,
    write: async value => { stored = value; },
    remove: async () => { stored = null; },
  }, "android", `http://127.0.0.1:${server.address().port}`, fetch, now);
  return { state, calls, createClient, stored: () => stored };
}

test("pairs on loopback, validates the device, restores then revokes its session", async t => {
  const f = await fixture(t);
  const app = f.createClient();
  assert.deepEqual(await app.load(), { kind: "signedOut" });
  assert.deepEqual(await app.pair("abcd-1234"), { workspaceTitle: "Synthetic paired workbook" });
  assert.deepEqual(JSON.parse(f.stored()), session);
  assert.deepEqual(await f.createClient().load(), { kind: "connected", account: { workspaceTitle: "Synthetic paired workbook" } });
  await app.signOut();
  assert.equal(f.state.revoked, true);
  assert.equal(f.stored(), null);
  assert.deepEqual(f.calls, [["POST", "/api/auth/pair/claim"], ["GET", "/api/auth/mobile/me"], ["GET", "/api/auth/mobile/me"], ["POST", "/api/auth/logout"]]);
});

test("invalid or reused code does not retain any credential", async t => {
  const f = await fixture(t);
  const app = f.createClient();
  await assert.rejects(app.pair("short"), { reason: "code" });
  assert.deepEqual(f.calls, []);
  await assert.rejects(app.pair("ZZZZ0000"), { reason: "code" });
  f.state.used = true;
  await assert.rejects(app.pair("ABCD1234"), { reason: "code" });
  assert.equal(f.stored(), null);
});

test("a mismatched device cannot persist a new token", async t => {
  const f = await fixture(t);
  f.state.badDevice = true;
  await assert.rejects(f.createClient().pair("ABCD1234"), { reason: "unavailable" });
  assert.equal(f.stored(), null);
});

test("a revoked session clears storage and returns no workspace", async t => {
  const f = await fixture(t, { stored: JSON.stringify(session) });
  f.state.revoked = true;
  assert.deepEqual(await f.createClient().load(), { kind: "signedOut" });
  assert.equal(f.stored(), null);
});

test("expired and malformed persisted sessions are cleared before HTTP", async t => {
  const expired = await fixture(t, { stored: JSON.stringify(session) });
  assert.deepEqual(await expired.createClient(() => 201).load(), { kind: "signedOut" });
  assert.deepEqual(expired.calls, []);
  assert.equal(expired.stored(), null);
  const malformed = await fixture(t, { stored: '{' });
  assert.deepEqual(await malformed.createClient().load(), { kind: "signedOut" });
  assert.deepEqual(malformed.calls, []);
  assert.equal(malformed.stored(), null);
});

test("temporary outage hides the account but never claims a successful logout", async t => {
  const f = await fixture(t, { stored: JSON.stringify(session) });
  f.state.unavailable = true;
  await assert.rejects(f.createClient().load(), { reason: "unavailable" });
  await assert.rejects(f.createClient().signOut(), { reason: "unavailable" });
  assert.deepEqual(JSON.parse(f.stored()), session);
});

test("lists owned sheets, attaches only on selection and revalidates the connected native workspace", async t => {
  const f = await fixture(t, { withoutWorkspace: true, stored: JSON.stringify(session) });
  const app = f.createClient();
  assert.deepEqual(await app.ownedSheets(), [{ id: "fixture-owned", name: "Synthetic paired workbook" }]);
  assert.equal(f.state.attached, false);
  await assert.rejects(app.attachSheet("foreign"), { reason: "sheetMissing" });
  assert.deepEqual(await app.attachSheet("fixture-owned"), { workspaceTitle: "Synthetic paired workbook" });
  assert.deepEqual(f.calls, [["GET", "/api/sheets/native-existing"], ["POST", "/api/sheets/native-existing"],
    ["POST", "/api/sheets/native-existing"], ["GET", "/api/auth/mobile/me"]]);
  assert.equal(f.state.create, null);
});

test("creates only on explicit request and reloads the verified native workspace", async t => {
  const f = await fixture(t, { withoutWorkspace: true });
  const app = f.createClient();
  assert.deepEqual(await app.pair("ABCD1234"), { workspaceTitle: null });
  assert.equal(f.state.create, null);
  await assert.rejects(app.createSheet(" "), { reason: "sheetName" });
  assert.deepEqual(await app.createSheet(" Native QA "), { workspaceTitle: "[zippp] Native QA" });
  assert.deepEqual(f.calls.slice(-2), [["POST", "/api/sheets/native-setup"], ["GET", "/api/auth/mobile/me"]]);
});

test("uncertain native creation does not automatically retry", async t => {
  const f = await fixture(t, { stored: JSON.stringify(session) });
  f.state.uncertain = true;
  await assert.rejects(f.createClient().createSheet("Native QA"), { reason: "sheetUnconfirmed" });
  assert.deepEqual(f.calls, [["POST", "/api/sheets/native-setup"]]);
  assert.deepEqual(JSON.parse(f.stored()), session);
});

test("Google browser handoff restores after return and verifies the native identity before storing it", async () => {
  const ticket = "a".repeat(64), verifier = "b".repeat(64), challenge = "c".repeat(64);
  let device = null, pending = null, authorized = false;
  const events = [];
  const create = () => createNativeAccountClient({ read: async () => device, write: async value => { device = value; }, remove: async () => { device = null; } },
    "android", undefined, async (url, init) => {
      const method = new URL(url).pathname;
      events.push(method);
      if (method.endsWith("/begin")) {
        assert.deepEqual(JSON.parse(init.body), { challenge });
        return Response.json({ ok: true, ticket }, { status: 201 });
      }
      if (method.endsWith("/redeem")) {
        assert.deepEqual(JSON.parse(init.body), { ticket, verifier });
        if (!authorized) return Response.json({ ok: false }, { status: 202 });
        return Response.json({ ok: true, token: session.bearer, expires_at: session.expiresAt, device: { id: session.deviceId } });
      }
      assert.equal(init.headers.Authorization, `Bearer ${session.bearer}`);
      assert.equal(device, null);
      return Response.json({ ok: true, device_id: session.deviceId, workspace: null });
    }, () => 100, {
      storage: { read: async () => pending, write: async value => { pending = value; }, remove: async () => { pending = null; } },
      newVerifier: () => verifier,
      challenge: async value => { assert.equal(value, verifier); return challenge; },
    });
  const link = await create().beginGoogle();
  assert.equal(link, `http://localhost:3000/api/auth/native/start?ticket=${ticket}`);
  assert.equal(device, null);
  assert.deepEqual(await create().load(), { kind: "awaitingGoogle" });
  authorized = true;
  assert.deepEqual(await create().load(), { kind: "connected", account: { workspaceTitle: null } });
  assert.equal(pending, null);
  assert.deepEqual(JSON.parse(device), session);
  assert.deepEqual(events, ["/api/auth/native/begin", "/api/auth/native/redeem", "/api/auth/native/redeem", "/api/auth/mobile/me"]);
});

test("a consumed Google handoff clears the pending verifier without using a session", async () => {
  let pending = JSON.stringify({ ticket: "a".repeat(64), verifier: "b".repeat(64), expiresAt: 200 });
  const client = createNativeAccountClient({ read: async () => null, write: async () => assert.fail("unexpected session"), remove: async () => {} },
    "android", undefined, async () => Response.json({ ok: false }, { status: 410 }), () => 100, {
      storage: { read: async () => pending, write: async () => assert.fail("unexpected ticket"), remove: async () => { pending = null; } },
      newVerifier: () => "", challenge: async () => "",
    });
  assert.deepEqual(await client.load(), { kind: "signedOut" });
  assert.equal(pending, null);
});

test("rejects non-loopback and malformed development API origins", () => {
  for (const origin of ["https://example.test", "http://127.0.0.1:5000/path", "http://127.0.0.1:65536", "http://192.168.0.1:4320"]) {
    assert.throws(() => createNativeAccountClient({}, "android", origin));
  }
});
