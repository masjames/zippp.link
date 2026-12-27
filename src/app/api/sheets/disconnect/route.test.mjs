import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { mock, test } from "node:test";

registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "next/server" ? `${specifier}.js` : specifier, context);
} });
mock.module("@/lib/auth/request-user", { namedExports: {
  resolveRequestUser: async req => {
    const id = req.headers.get("x-test-user");
    return id ? { user: { userId: id, email: null, admin: false, source: "mobile" } } : { user: null, error: "UNAUTHORIZED" };
  },
} });
mock.module("@/lib/billing/redis", { namedExports: { billingConfigured: () => false, command: async () => null } });
mock.module(new URL("../../../../lib/google/session.ts", import.meta.url).href, { namedExports: { sessionUserId: async () => null } });
const dir = await mkdtemp(path.join(tmpdir(), "zippp-disconnect-"));
process.env.ZIPPP_DATA_DIR = dir;
delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.BLOB_READ_WRITE_TOKEN;
const store = await import("../../../../lib/google/workspace-store.ts");
const cache = await import("../../../../lib/google/ledger-cache.ts");
const { POST } = await import("./route.ts");
const ws = (user, id) => ({ google_user_id: user, spreadsheet_id: id, spreadsheet_title: "t", sheet_tab: "Sheet1", template_id: "personal-expense",
  column_map: {}, constants: {}, staff_names: [], outlets: [], default_outlet: null, headers: [] });
const post = user => POST(new Request("http://127.0.0.1/api/sheets/disconnect", { method: "POST", headers: user ? { "x-test-user": user } : {} }));

test("disconnect removes only the caller's link and cached reads", async t => {
  t.after(() => rm(dir, { recursive: true, force: true }));
  await store.saveWorkspace(ws("test-a", "sheet-a"));
  await store.saveWorkspace(ws("test-b", "sheet-b"));
  await cache.writeLedgerCache("test-a", "sheet-a", [["Date"]]);
  await cache.writeLedgerCache("test-b", "sheet-b", [["Date"]]);
  assert.equal((await post("")).status, 401);
  const res = await post("test-a");
  assert.deepEqual(await res.json(), { ok: true, disconnected: true });
  assert.equal(await store.loadWorkspaceForUser("test-a"), null);
  assert.equal(await cache.readLedgerCache("test-a", "sheet-a"), null);
  assert.ok(await store.loadWorkspaceForUser("test-b"));
  assert.ok(await cache.readLedgerCache("test-b", "sheet-b"));
  assert.deepEqual(await (await post("test-a")).json(), { ok: true, disconnected: false });
});
