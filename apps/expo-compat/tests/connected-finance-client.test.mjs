import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { createConnectedFinanceClient } from "../src/local-finance-client.ts";

const memory = () => { const m = new Map(); return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); }, removeItem: async (k) => { m.delete(k); } }; };

test("connected client sends the real bearer, keeps the same key across a lost response, never calls /session", async (t) => {
  const seen = [];
  let drop = true, revision = 0;
  const applied = new Set();
  const server = createServer(async (req, res) => {
    seen.push([req.method, req.url, req.headers.authorization, req.headers["idempotency-key"]]);
    const json = (s, b) => res.writeHead(s, { "Content-Type": "application/json" }).end(JSON.stringify(b));
    if (req.headers.authorization !== "Bearer real-device-token") return json(401, { code: "UNAUTHORIZED" });
    if (req.method === "POST") {
      const k = req.headers["idempotency-key"];
      if (!applied.has(k)) { applied.add(k); revision++; }
      if (drop) { drop = false; return req.socket.destroy(); }
    }
    json(200, { state: { accounts: [] }, revision, updatedAt: "now", identity: "connected", spaceId: "personal" });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => new Promise((r) => server.close(r)));
  const base = `http://127.0.0.1:${server.address().port}/api/ledger`;
  const storage = memory();
  let n = 0;
  const make = () => createConnectedFinanceClient(storage, () => `key-000000${++n}`, base, async () => ({ Authorization: "Bearer real-device-token" }), "user-a");
  await assert.rejects(make().submit({ type: "settings.update", input: { key: "coaching", value: true } }));
  const restarted = make();
  assert.ok(await restarted.pending());
  const { snapshot } = await restarted.retry();
  assert.equal(snapshot.revision, 1);
  assert.equal(await restarted.pending(), null);
  const posts = seen.filter((s) => s[0] === "POST");
  assert.equal(posts.length, 2);
  assert.equal(posts[0][3], posts[1][3]);
  assert.ok(seen.every((s) => !s[1].includes("/session")));
  assert.throws(() => createConnectedFinanceClient(storage, () => "k", "https://evil.test/api/ledger", async () => ({}), "u"), /LEDGER_URL_REQUIRED/);
});
