import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { mock, test } from "node:test";
import { PERSONAL_EXPENSE_HEADERS } from "../../../../lib/google/templates.ts";

registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "next/server" ? `${specifier}.js` : specifier, context);
} });
let run;
class SheetsAuthError extends Error {}
mock.module("@/lib/auth/mobile-auth", { namedExports: {
  resolveBearerUser: async req => req.headers.get("Authorization") === "Bearer synthetic-existing" ? run.auth : { user: null, error: "UNAUTHORIZED" },
} });
mock.module("@/lib/google/sheets", { namedExports: {
  SheetsAuthError,
  async findZippSpreadsheets(owner, options) { assert.equal(options.ownedOnly, true); run.events.push(["list", owner]); return run.hits[owner] ?? []; },
  async getSpreadsheetMeta(id, owner) { run.events.push(["meta", id, owner]); return { spreadsheetId: id, title: "[zippp] Test Sheet", sheetTabs: ["Sheet1"] }; },
  async getHeaderRow(id, tab, owner) { run.events.push(["headers", id, tab, owner]); return run.headers; },
} });
mock.module("@/lib/google/workspace-store", { namedExports: {
  async loadWorkspaceForUser(owner) { return run.saved.get(owner) ?? null; },
  async saveWorkspace(ws) { run.events.push(["save", ws.google_user_id]); run.saved.set(ws.google_user_id, ws); return ws; },
} });
const { GET, POST } = await import("./route.ts");
const connect = { spreadsheetId: "owned-a" };

async function setup(t) {
  const directory = await mkdtemp(path.join(tmpdir(), "zippp-native-existing-"));
  const flags = { NODE_ENV: "development", MOBILE_API_ENABLED: "true", ZIPPP_LOCAL_NATIVE_OAUTH: "1", ZIPPP_LOCAL_SHEET_REOPEN_ONLY: "1",
    ZIPPP_DATA_DIR: directory, VERCEL: undefined };
  for (const [key, value] of Object.entries(flags)) {
    const previous = process.env[key];
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
  t.after(() => rm(directory, { recursive: true, force: true }));
  run = { auth: { user: { userId: "test-a" } }, events: [], saved: new Map(), headers: [...PERSONAL_EXPENSE_HEADERS],
    hits: { "test-a": [{ id: "owned-a", name: "[zippp] Test Sheet", modifiedTime: null }], "test-b": [{ id: "owned-b", name: "[zippp] B only" }] } };
}
function request(body, authorized = true, host = "127.0.0.1") {
  return new Request(`http://${host}/api/sheets/native-existing`, {
    method: body ? "POST" : "GET",
    headers: { ...(authorized ? { Authorization: "Bearer synthetic-existing" } : { Cookie: "synthetic-web=1" }), "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

test("existing workbook route stays local, bearer only, and disabled in production", async t => {
  await setup(t);
  assert.equal((await GET(request(undefined, true, "example.test"))).status, 404);
  assert.equal((await GET(request(undefined, false))).status, 401);
  run.auth = { user: null, error: "DEVICE_REVOKED" };
  assert.equal((await POST(request(connect))).status, 401);
  process.env.NODE_ENV = "production";
  assert.equal((await GET(request())).status, 404);
  assert.deepEqual(run.events, []);
});

test("lists only device owner's candidates and rejects other workbook IDs before Sheets reads", async t => {
  await setup(t);
  const response = await GET(request());
  assert.deepEqual(await response.json(), { ok: true, candidates: [{ id: "owned-a", name: "[zippp] Test Sheet" }] });
  assert.equal((await POST(request({ spreadsheetId: "owned-b" }))).status, 404);
  assert.equal((await POST(request({ ...connect, userId: "test-b" }))).status, 400);
  assert.deepEqual(run.events, [["list", "test-a"], ["list", "test-a"]]);
});

test("attaches matching headers without a provider write and will not replace the workspace", async t => {
  await setup(t);
  const response = await POST(request(connect));
  assert.deepEqual(await response.json(), { ok: true, workspaceTitle: "[zippp] Test Sheet" });
  assert.equal(run.saved.get("test-a").template_id, "personal-expense");
  assert.equal(run.saved.get("test-a").column_map.merchant, "Merchant");
  assert.equal((await POST(request(connect))).status, 200);
  assert.equal((await POST(request({ spreadsheetId: "owned-b" }))).status, 409);
  assert.deepEqual(run.events, [["list", "test-a"], ["meta", "owned-a", "test-a"],
    ["headers", "owned-a", "Sheet1", "test-a"], ["save", "test-a"]]);
});

test("unrecognized layout never persists an attachment", async t => {
  await setup(t);
  run.headers = ["Date", "Description"];
  assert.equal((await POST(request(connect))).status, 422);
  assert.equal(run.saved.size, 0);
});
