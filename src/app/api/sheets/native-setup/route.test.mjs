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
let scenario;
class SheetsAuthError extends Error {}
mock.module("@/lib/auth/mobile-auth", { namedExports: {
  resolveBearerUser: async req => req.headers.get("Authorization") === "Bearer synthetic-native"
    ? scenario.auth : { user: null, error: "UNAUTHORIZED" },
} });
mock.module("@/lib/google/sheets", { namedExports: {
  SheetsAuthError,
  findZippSpreadsheets: async owner => { scenario.events.push(["lookup", owner]); return scenario.hits; },
  async createTemplateSpreadsheet(template, title, owner) {
    scenario.events.push(["create", template, title, owner]);
    if (scenario.beforeReply) await scenario.beforeReply();
    if (scenario.uncertain) throw new Error("synthetic delivery error");
    return { meta: { spreadsheetId: `fixture-${owner}`, title }, sheetTab: "Sheet1", headers: [...PERSONAL_EXPENSE_HEADERS] };
  },
} });
mock.module("@/lib/google/workspace-store", { namedExports: {
  async loadWorkspaceForUser(owner) { scenario.events.push(["read", owner]); return scenario.workspaces.get(owner) ?? null; },
  async saveWorkspace(value) { scenario.workspaces.set(value.google_user_id, value); scenario.events.push(["save", value.google_user_id]); return value; },
} });
const { POST } = await import("./route.ts");

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), "zippp-native-sheet-"));
  const flags = { NODE_ENV: "development", MOBILE_API_ENABLED: "true", ZIPPP_LOCAL_NATIVE_SHEET: "1", ZIPPP_LOCAL_SHEET_CREATE: "1",
    ZIPPP_LOCAL_SHEET_REOPEN_ONLY: undefined, ZIPPP_DATA_DIR: directory, VERCEL: undefined };
  for (const [key, value] of Object.entries(flags)) {
    const previous = process.env[key];
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
  t.after(() => rm(directory, { recursive: true, force: true }));
  scenario = { auth: { user: { userId: "synthetic-owner-a" } }, events: [], workspaces: new Map(), hits: [] };
}
function post(body = { sheetName: "Native test" }, bearer = true, host = "127.0.0.1") {
  return POST(new Request(`http://${host}/api/sheets/native-setup`, { method: "POST", body: JSON.stringify(body),
    headers: bearer ? { Authorization: "Bearer synthetic-native" } : { Cookie: "synthetic-web-session=present" } }));
}

test("native Sheet creation stays dark outside the explicit local gate", async t => {
  await fixture(t);
  assert.equal((await post(undefined, true, "example.test")).status, 404);
  for (const key of ["MOBILE_API_ENABLED", "ZIPPP_LOCAL_NATIVE_SHEET", "ZIPPP_LOCAL_SHEET_CREATE"]) {
    const value = process.env[key]; delete process.env[key];
    assert.equal((await post()).status, 404); process.env[key] = value;
  }
  process.env.ZIPPP_LOCAL_SHEET_REOPEN_ONLY = "1";
  assert.equal((await post()).status, 403);
  delete process.env.ZIPPP_LOCAL_SHEET_REOPEN_ONLY;
  process.env.NODE_ENV = "production";
  assert.equal((await post()).status, 404);
  assert.deepEqual(scenario.events, []);
});

test("cookie-only, revoked devices and caller-supplied owner fields never reach storage or Google", async t => {
  await fixture(t);
  assert.equal((await post(undefined, false)).status, 401);
  assert.equal((await post({ sheetName: "Native test", owner: "other" })).status, 400);
  assert.equal((await post({ sheetName: "  " })).status, 400);
  scenario.auth = { user: null, error: "DEVICE_REVOKED" };
  assert.equal((await post()).status, 401);
  assert.deepEqual(scenario.events, []);
});

test("creates, maps and replays a first personal workbook only for the bearer subject", async t => {
  await fixture(t);
  let response = await post();
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { ok: true, workspaceTitle: "[zippp] Native test" });
  assert.deepEqual(scenario.events, [["read", "synthetic-owner-a"], ["lookup", "synthetic-owner-a"],
    ["create", "personal-expense", "[zippp] Native test", "synthetic-owner-a"], ["save", "synthetic-owner-a"]]);
  assert.equal(scenario.workspaces.get("synthetic-owner-a").column_map.merchant, "Merchant");
  assert.equal((await post()).status, 200);
  assert.equal((await post({ sheetName: "Other name" })).status, 409);
  scenario.auth = { user: { userId: "synthetic-owner-b" } };
  response = await post();
  assert.equal(response.status, 201);
  assert.equal(scenario.workspaces.get("synthetic-owner-b").spreadsheet_id, "fixture-synthetic-owner-b");
  assert.equal(scenario.events.filter(([stage]) => stage === "create").length, 2);
});

test("preserves an existing connection and rejects a title already visible in Drive", async t => {
  await fixture(t);
  scenario.workspaces.set("synthetic-owner-a", { spreadsheet_id: "prior" });
  assert.equal((await post()).status, 409);
  scenario.workspaces.clear();
  scenario.hits = [{ name: "[zippp] Native test" }];
  assert.equal((await post()).status, 409);
  assert.equal(scenario.events.filter(([stage]) => stage === "create").length, 0);
});

test("a concurrent different title and an ambiguous delivery cannot create again", async t => {
  await fixture(t);
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  scenario.beforeReply = () => { entered.resolve(); return release.promise; };
  scenario.uncertain = true;
  const pending = post();
  try {
    assert.ok(await Promise.race([entered.promise.then(() => true), pending.then(() => false)]));
    assert.equal((await post({ sheetName: "Concurrent title" })).status, 503);
  } finally { release.resolve(); }
  assert.equal((await pending).status, 503);
  assert.equal((await post()).status, 503);
  assert.equal(scenario.events.filter(([stage]) => stage === "create").length, 1);
  assert.equal(scenario.workspaces.size, 0);
});
