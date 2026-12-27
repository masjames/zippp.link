import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mock, test } from "node:test";
import { PERSONAL_EXPENSE_HEADERS } from "../../../../lib/google/templates.ts";

registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "next/server" ? `${specifier}.js` : specifier, context);
} });

let run;
class SheetsApiError extends Error { status = 503; }
class SheetsAuthError extends Error {}
mock.module("@/lib/google/token-store", { namedExports: {
  hasTokens: async () => run.signedIn,
  peekGoogleUserId: async () => run.subject,
} });
mock.module("@/lib/google/sheets", { namedExports: {
  SheetsApiError,
  SheetsAuthError,
  findZippSpreadsheets: async () => { run.actions.push("find"); if (run.findError) throw run.findError; return run.hits; },
  pickBestZippSheet: (hits) => hits.length === 1 ? hits[0] : null,
  getSpreadsheetMeta: async (id) => {
    assert.equal(id, run.existing?.spreadsheetId);
    run.actions.push(["meta", id]);
    return run.existing;
  },
  getHeaderRow: async (id, tab) => {
    assert.equal(id, run.existing?.spreadsheetId);
    assert.ok(run.existing.sheetTabs.includes(tab));
    run.actions.push(["headers", id, tab]);
    return run.existingHeaders;
  },
  async createTemplateSpreadsheet(template, title) {
    run.actions.push({ template, title });
    if (run.beforeProviderReturns) await run.beforeProviderReturns();
    if (run.providerError) throw run.providerError;
    const spreadsheetId = `fixture-${run.subject}`;
    run.hits.push({ id: spreadsheetId, name: title });
    return { meta: { spreadsheetId, title }, sheetTab: "Expense", headers: [...PERSONAL_EXPENSE_HEADERS] };
  },
} });
mock.module("@/lib/google/workspace-store", { namedExports: {
  async saveWorkspace(workspace) { run.actions.push(workspace); run.workspace = workspace; return workspace; },
  loadWorkspaceForUser: async (subject) => run.workspace?.google_user_id === subject ? run.workspace : null,
  workspacePublic: (workspace) => workspace,
} });
const { POST } = await import("./route.ts");
const create = { mode: "create", templateId: "personal-expense", sheetName: "QA workbook" };

function setup(overrides = {}) {
  run = { signedIn: true, subject: "owner-a", hits: [], actions: [], ...overrides };
}
function post(body) {
  return POST(new Request("http://localhost:3000/api/sheets/connect", {
    method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
  }));
}

test("no provider calls or workspace writes without an authenticated Google subject", async () => {
  for (const overrides of [{ signedIn: false }, { subject: null }]) {
    setup(overrides);
    assert.equal((await post(create)).status, 401);
    assert.deepEqual(run.actions, []);
  }
});

test("invalid JSON and empty names do not start a Sheets operation", async () => {
  for (const body of ["null", "[]", "1", "{", { ...create, sheetName: "  " }]) {
    setup();
    assert.equal((await post(body)).status, 400);
    assert.deepEqual(run.actions, []);
  }
});

test("find is read-only and reports when no workbook exists", async () => {
  setup();
  const response = await post({ mode: "find" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, none: true, candidates: [] });
  assert.deepEqual(run.actions, ["find"]);
});

test("explicit create presets the template and connects the verified owner's new workbook", async (t) => {
  const log = t.mock.method(console, "info", () => {});
  for (const subject of ["owner-a", "owner-b"]) {
    setup({ subject });
    const response = await post({ ...create, googleUserId: "other-user" });
    const { created, workspace } = await response.json();
    assert.equal(response.status, 200);
    assert.equal(created, true);
    assert.equal(workspace.google_user_id, subject);
    assert.equal(workspace.spreadsheet_id, `fixture-${subject}`);
    assert.equal(workspace.template_id, "personal-expense");
    assert.deepEqual(workspace.headers, PERSONAL_EXPENSE_HEADERS);
    assert.deepEqual(run.actions, ["find", { template: "personal-expense", title: "[zippp] QA workbook" }, workspace]);
  }
  assert.equal(log.mock.callCount(), 0, "diagnostic only emits for the local guard");
});

const existing = { spreadsheetId: "existing-fixture", title: "[zippp] Existing test workbook", sheetTabs: ["Expense"] };

test("discovering an app-created workbook with exact personal headers restores My spending without a new create", async () => {
  setup({ existing, existingHeaders: [...PERSONAL_EXPENSE_HEADERS], hits: [{ id: existing.spreadsheetId, name: existing.title }] });
  const response = await post({ mode: "find" });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.created, false);
  assert.equal(result.workspace.template_id, "personal-expense");
  assert.equal(result.workspace.google_user_id, "owner-a");
  assert.equal(result.workspace.column_map.merchant, "Merchant");
  assert.deepEqual(run.actions, ["find", ["meta", existing.spreadsheetId], ["headers", existing.spreadsheetId, "Expense"], result.workspace]);
});

test("reconnecting the same workbook and unchanged headers preserves the saved tab and mapping", async () => {
  const saved = { google_user_id: "owner-a", spreadsheet_id: existing.spreadsheetId, spreadsheet_title: existing.title,
    sheet_tab: "Expense", template_id: "personal-expense", headers: [...PERSONAL_EXPENSE_HEADERS], column_map: { merchant: "Description" } };
  setup({ existing: { ...existing, sheetTabs: ["Other", "Expense"] }, existingHeaders: saved.headers, workspace: saved });
  const response = await post({ spreadsheetId: existing.spreadsheetId });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, created: false, workspace: saved });
  assert.deepEqual(run.actions, [["meta", existing.spreadsheetId], ["headers", existing.spreadsheetId, "Expense"]]);
});

test("unrecognized headers preserve the legacy default without guessing from the workbook title", async () => {
  setup({ existing: { ...existing, title: "[zippp] Expenses" }, existingHeaders: PERSONAL_EXPENSE_HEADERS.slice(0, -1) });
  const response = await post({ spreadsheetId: existing.spreadsheetId });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).workspace.template_id, "resto-inventory");
});

test("retry against an already visible title does not create or write again", async () => {
  setup();
  assert.equal((await post(create)).status, 200);
  run.actions = [];
  const response = await post({ ...create, sheetName: "qa workbook" });
  assert.equal(response.status, 409);
  assert.equal((await response.json()).duplicateName, true);
  assert.deepEqual(run.actions, ["find"]);
});

test("an unexpected provider error exposes no details and does not persist a connection", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  setup({ providerError: new Error("synthetic-private-provider-detail") });
  const response = await post(create);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { ok: false, error: "Failed to connect spreadsheet." });
  assert.deepEqual(run.actions, ["find", { template: "personal-expense", title: "[zippp] QA workbook" }]);
  assert.deepEqual(log.mock.calls.map((call) => call.arguments), [["POST /api/sheets/connect failed"]]);
});

async function localGuard(t) {
  const directory = await mkdtemp(join(tmpdir(), "zippp-sheet-create-test-"));
  const overrides = { NODE_ENV: "development", ZIPPP_LOCAL_SHEET_CREATE: "1", ZIPPP_LOCAL_SHEET_REOPEN_ONLY: undefined, ZIPPP_DATA_DIR: directory, VERCEL: undefined };
  for (const [name, value] of Object.entries(overrides)) {
    const previous = process.env[name];
    t.after(() => { if (previous === undefined) delete process.env[name]; else process.env[name] = previous; });
    if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
  t.after(() => rm(directory, { recursive: true, force: true }));
}

test("local reopen-only runner blocks creation and can connect the existing workbook", async (t) => {
  await localGuard(t);
  process.env.ZIPPP_LOCAL_SHEET_REOPEN_ONLY = "1";
  setup({ existing, existingHeaders: [...PERSONAL_EXPENSE_HEADERS] });
  const denied = await post(create);
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).code, "SHEET_CREATE_DISABLED");
  assert.deepEqual(run.actions, []);
  const reopened = await post({ spreadsheetId: existing.spreadsheetId });
  assert.equal(reopened.status, 200);
  assert.equal((await reopened.json()).workspace.template_id, "personal-expense");
});

test("local guard excludes an in-flight duplicate and replays only the current connected Sheet", async (t) => {
  await localGuard(t);
  const log = t.mock.method(console, "info", () => {});
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  setup({ beforeProviderReturns: () => { entered.resolve(); return release.promise; } });
  const first = post(create);
  const start = await Promise.race([entered.promise.then(() => true), first.then(() => false)]);
  assert.ok(start, "first request reached Sheets");
  try {
    const concurrent = await post({ ...create, sheetName: "qa workbook" });
    assert.equal(concurrent.status, 503);
    assert.equal((await concurrent.json()).code, "SHEET_CREATE_UNCONFIRMED");
  } finally { release.resolve(); }
  const confirmed = await first;
  assert.equal(confirmed.status, 200);
  const created = await confirmed.json();
  // No additional provider request succeeds even when Drive still has no matching title.
  run.hits = [];
  run.actions = [];
  const replay = await post(create);
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), created);
  assert.equal((await post({ ...create, templateId: "custom" })).status, 409);
  run.workspace = { ...run.workspace, spreadsheet_id: "other" };
  assert.equal((await post(create)).status, 409);
  assert.deepEqual(run.actions, []);
  assert.deepEqual(log.mock.calls.map(call => call.arguments[0]), [
    "ZIPPP_SHEET_SMOKE submitted", "ZIPPP_SHEET_SMOKE submitted", "ZIPPP_SHEET_SMOKE pending",
    "ZIPPP_SHEET_SMOKE connected", "ZIPPP_SHEET_SMOKE submitted", "ZIPPP_SHEET_SMOKE replayed",
    "ZIPPP_SHEET_SMOKE submitted", "ZIPPP_SHEET_SMOKE name-in-use",
    "ZIPPP_SHEET_SMOKE submitted", "ZIPPP_SHEET_SMOKE name-in-use",
  ]);
});

test("local guard retains an ambiguous submission even when the workbook is not visible, isolated by owner", async (t) => {
  await localGuard(t);
  const log = t.mock.method(console, "info", () => {});
  setup({ providerError: new Error("synthetic dropped result") });
  const uncertain = await post(create);
  assert.equal(uncertain.status, 503);
  assert.equal((await uncertain.json()).code, "SHEET_CREATE_UNCONFIRMED");
  assert.deepEqual(log.mock.calls.map(call => call.arguments), [["ZIPPP_SHEET_SMOKE submitted"], ["ZIPPP_SHEET_SMOKE provider-unconfirmed"]]);
  assert.equal(run.hits.length, 0);
  run.actions = [];
  assert.equal((await post(create)).status, 503);
  assert.deepEqual(run.actions, []);
  setup({ subject: "other-owner" });
  assert.equal((await post(create)).status, 200);
});

test("a pre-create failure permits a local retry", async (t) => {
  await localGuard(t);
  t.mock.method(console, "error", () => {});
  setup({ findError: new Error("synthetic list unavailable") });
  assert.equal((await post(create)).status, 500);
  assert.deepEqual(run.actions, ["find"]);
  delete run.findError;
  assert.equal((await post(create)).status, 200);
});
