import assert from "node:assert/strict";
import { test } from "node:test";
import { claimSheetCreate, setCreateClaimCommand } from "./create-claim.ts";

function fakeRedis() {
  const data = new Map<string, string>();
  const calls: unknown[][] = [];
  const run = async (args: unknown[]) => {
    calls.push(args);
    const [op, key, value, flag] = args as string[];
    if (op === "GET") return data.get(key) ?? null;
    if (op === "DEL") return data.delete(key) ? 1 : 0;
    if (op === "SET" && flag === "NX") { if (data.has(key)) return null; data.set(key, value); return "OK"; }
    if (op === "SET" && flag === "XX") { if (!data.has(key)) return null; data.set(key, value); return "OK"; }
    throw new Error(`unexpected ${op}`);
  };
  return { data, calls, run };
}

test("durable claim: one create per user and title across instances; uncertain stays pending", async () => {
  const redis = fakeRedis();
  setCreateClaimCommand(redis.run);
  try {
    const first = await claimSheetCreate("user-a", "ledger:[zippp] Money");
    assert.equal(first?.kind, "claimed");
    // A second instance (or a retry after a lost reply) sees the pending claim and must not create.
    assert.equal((await claimSheetCreate("user-a", "ledger:[zippp] MONEY"))?.kind, "pending");
    // Another user or title is independent.
    assert.equal((await claimSheetCreate("user-b", "ledger:[zippp] Money"))?.kind, "claimed");
    if (first?.kind !== "claimed") throw new Error("expected claim");
    await first.complete("sheet-123");
    assert.deepEqual(await claimSheetCreate("user-a", "ledger:[zippp] Money"), { kind: "completed", spreadsheetId: "sheet-123" });
    // Release only happens before calling Google (a definite "not created").
    const other = await claimSheetCreate("user-c", "ledger:[zippp] X");
    if (other?.kind !== "claimed") throw new Error("expected claim");
    await other.releaseBeforeCreate();
    assert.equal((await claimSheetCreate("user-c", "ledger:[zippp] X"))?.kind, "claimed");
    assert.ok([...redis.data.keys()].every((k) => k.startsWith("zippp:sheet-create:v1:") && !k.includes("user-")), "keys hold no user ids");
  } finally { setCreateClaimCommand(null); }
});

test("deployed without a durable store: no claim, so the caller refuses to create", async () => {
  const saved = { vercel: process.env.VERCEL, url: process.env.UPSTASH_REDIS_REST_URL };
  process.env.VERCEL = "1"; delete process.env.UPSTASH_REDIS_REST_URL;
  try { assert.equal(await claimSheetCreate("user-a", "ledger:[zippp] Money"), null); }
  finally { if (saved.vercel === undefined) delete process.env.VERCEL; else process.env.VERCEL = saved.vercel; if (saved.url) process.env.UPSTASH_REDIS_REST_URL = saved.url; }
});
