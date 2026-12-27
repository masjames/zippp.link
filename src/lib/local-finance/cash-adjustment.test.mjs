import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { startLocalFinanceServer } from "../../../scripts/local-finance-server.mjs";

const gateNames = ["NODE_ENV", "ZIPPP_LOCAL_FINANCE", "VERCEL", "CI"];
function enableFixture(t) {
  const before = Object.fromEntries(gateNames.map((name) => [name, process.env[name]]));
  for (const name of gateNames) delete process.env[name];
  process.env.NODE_ENV = "development";
  process.env.ZIPPP_LOCAL_FINANCE = "1";
  t.after(() => {
    for (const name of gateNames) {
      if (before[name] === undefined) delete process.env[name];
      else process.env[name] = before[name];
    }
  });
}

test("cash.adjust is local, scoped, stale-safe, idempotent, and a neutral immutable history event", async (t) => {
  enableFixture(t);
  const directory = await mkdtemp(join(tmpdir(), "zippp-cash-adjust-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filename = join(directory, "cash.sqlite");
  let running = await startLocalFinanceServer({ filename, port: 0 });
  t.after(async () => running?.close());

  let sequence = 0;
  const request = async (path = "", body, session, key = `cash-http-${String(++sequence).padStart(4, "0")}`, extra = {}) => {
    const response = await fetch(running.url + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(session ? { Authorization: `Bearer ${session.token}`, "X-Space-Id": session.spaceId } : {}),
        ...(body === undefined ? {} : { "Idempotency-Key": key }),
        ...extra,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json() };
  };
  const login = async (identity) => {
    const result = await request("/session", { identity });
    assert.equal(result.status, 200);
    return result.body;
  };
  let owner = await login("test-a");
  let other = await login("test-b");
  assert.equal((await request("", undefined, owner, undefined, { "X-Space-Id": other.spaceId })).status, 403);
  assert.equal((await request("", { type: "cash.adjust", input: {} })).status, 401);
  const before = (await request("", undefined, owner)).body;
  const cash = before.state.accounts.find((account) => account.kind === "cash");
  const bank = before.state.accounts.find((account) => account.kind === "bank");
  assert.ok(cash && bank);
  assert.equal(cash.balance, 100_000);
  const otherBefore = (await request("", undefined, other)).body.state;

  // Remove the additive field as an older SQLite JSON snapshot would have it.
  await running.close();
  const database = new DatabaseSync(filename);
  const stored = database.prepare("SELECT state FROM snapshots WHERE owner=? AND space=?").get("test-a", "space-a");
  assert.ok(stored);
  const legacyState = JSON.parse(String(stored.state));
  delete legacyState.cashAdjustments;
  database.prepare("UPDATE snapshots SET state=? WHERE owner=? AND space=?")
    .run(JSON.stringify(legacyState), "test-a", "space-a");
  database.close();
  running = await startLocalFinanceServer({ filename, port: 0 });
  owner = await login("test-a");
  other = await login("test-b");
  const legacyRead = await request("", undefined, owner);
  assert.equal(legacyRead.status, 200);
  assert.equal(legacyRead.body.state.cashAdjustments, undefined, "old snapshot remains readable without a migration");

  const expenses = (state) => state.transactions.filter((item) => item.kind === "expense").map((item) => item.id);
  const incomes = (state) => state.transactions.filter((item) => item.kind === "income").map((item) => item.id);
  const initialExpenseIds = expenses(before.state);
  const initialIncomeIds = incomes(before.state);
  const adjust = (expectedBalance, countedBalance) => ({ type: "cash.adjust", input: {
    accountId: cash.id, expectedBalance, countedBalance,
  } });

  const positive = adjust(100_000, 130_000);
  const positiveKey = "cash-positive-0001";
  const raised = await request("", positive, owner, positiveKey);
  assert.equal(raised.status, 200, `positive adjustment should pass; got ${raised.body.code}`);
  assert.equal(raised.body.entityId, raised.body.state.cashAdjustments.at(-1).id);
  assert.deepEqual(raised.body.state.cashAdjustments.at(-1), {
    id: raised.body.entityId, accountId: cash.id, expectedBalance: 100_000,
    countedBalance: 130_000, delta: 30_000, createdAt: raised.body.state.cashAdjustments.at(-1).createdAt,
  });
  assert.ok(Number.isFinite(Date.parse(raised.body.state.cashAdjustments.at(-1).createdAt)));
  assert.equal(raised.body.state.accounts.find((account) => account.id === cash.id).balance, 130_000);
  assert.deepEqual(raised.body.state.accounts.filter((account) => account.id !== cash.id), before.state.accounts.filter((account) => account.id !== cash.id));
  assert.deepEqual(raised.body.state.transactions, before.state.transactions, "adjustment is not a transaction");
  assert.deepEqual(expenses(raised.body.state), initialExpenseIds);
  assert.deepEqual(incomes(raised.body.state), initialIncomeIds);

  const replay = await request("", positive, owner, positiveKey);
  assert.equal(replay.status, 200);
  assert.equal(replay.body.replayed, true);
  assert.equal(replay.body.state.cashAdjustments.length, 1);
  assert.equal(replay.body.state.accounts.find((account) => account.id === cash.id).balance, 130_000);
  const keyConflict = await request("", adjust(100_000, 125_000), owner, positiveKey);
  assert.equal(keyConflict.status, 409);
  assert.equal(keyConflict.body.code, "IDEMPOTENCY_CONFLICT");

  const lowered = await request("", adjust(130_000, 90_000), owner, "cash-negative-0001");
  assert.equal(lowered.status, 200);
  assert.equal(lowered.body.state.cashAdjustments.at(-1).delta, -40_000);
  assert.equal(lowered.body.state.accounts.find((account) => account.id === cash.id).balance, 90_000);
  assert.deepEqual(lowered.body.state.transactions, before.state.transactions);

  const countedZero = await request("", adjust(90_000, 0), owner, "cash-count-zero-001");
  assert.equal(countedZero.status, 200, "zero is a valid counted balance");
  assert.equal(countedZero.body.state.cashAdjustments.at(-1).delta, -90_000);
  assert.equal(countedZero.body.state.accounts.find((account) => account.id === cash.id).balance, 0);
  assert.deepEqual(countedZero.body.state.transactions, before.state.transactions);

  const beforeNoDifference = await request("", undefined, owner);
  const noDifference = await request("", adjust(0, 0), owner, "cash-no-diff-0001");
  assert.equal(noDifference.status, 409);
  assert.equal(noDifference.body.code, "NO_CASH_DIFFERENCE");
  assert.deepEqual((await request("", undefined, owner)).body, beforeNoDifference.body, "zero delta writes neither snapshot nor revision");
  const reusedAfterNoop = await request("", adjust(0, 1_000), owner, "cash-no-diff-0001");
  assert.equal(reusedAfterNoop.status, 200, "rejected no-op did not reserve an operation key");
  assert.equal(reusedAfterNoop.body.state.accounts.find((account) => account.id === cash.id).balance, 1_000);

  const beforeStale = await request("", undefined, owner);
  const stale = await request("", adjust(0, 500), owner, "cash-stale-00001");
  assert.equal(stale.status, 409);
  assert.equal(stale.body.code, "CASH_BALANCE_CHANGED");
  assert.deepEqual((await request("", undefined, owner)).body, beforeStale.body);

  for (const invalid of [
    { expectedBalance: "1,000" }, { expectedBalance: 1.5 }, { expectedBalance: Number.MAX_SAFE_INTEGER + 1 },
    { countedBalance: -1 }, { countedBalance: 1.5 }, { countedBalance: "100" },
    { countedBalance: Number.MAX_SAFE_INTEGER + 1 }, { extra: true },
  ]) {
    const input = { ...adjust(1_000, 2_000).input, ...invalid };
    const rejected = await request("", { type: "cash.adjust", input }, owner);
    assert.equal(rejected.status, 400, JSON.stringify(invalid));
    assert.deepEqual((await request("", undefined, owner)).body, beforeStale.body);
  }
  const nonCash = await request("", { type: "cash.adjust", input: {
    accountId: bank.id, expectedBalance: bank.balance, countedBalance: bank.balance + 1,
  } }, owner);
  assert.equal(nonCash.status, 400);
  assert.equal(nonCash.body.code, "CASH_ACCOUNT_REQUIRED");
  const overflow = await request("", adjust(1_000, Number.MAX_SAFE_INTEGER), owner, "cash-overflow-001");
  assert.equal(overflow.status, 400);
  assert.equal(overflow.body.code, "AMOUNT_OVERFLOW");
  assert.deepEqual((await request("", undefined, owner)).body, beforeStale.body);

  assert.deepEqual((await request("", undefined, other)).body.state, otherBefore, "test-a changes never affect test-b Space");
  await running.close();
  running = await startLocalFinanceServer({ filename: join(directory, "cash.sqlite"), port: 0 });
  assert.equal((await request("", undefined, owner)).status, 401, "sessions do not persist through restart");
  owner = await login("test-a");
  const persisted = await request("", undefined, owner);
  assert.equal(persisted.status, 200);
  assert.equal(persisted.body.state.accounts.find((account) => account.id === cash.id).balance, 1_000);
  assert.equal(persisted.body.state.cashAdjustments.length, 4);
  assert.deepEqual(persisted.body.state.transactions, before.state.transactions);
  const afterRestartReplay = await request("", adjust(0, 1_000), owner, "cash-no-diff-0001");
  assert.equal(afterRestartReplay.status, 200);
  assert.equal(afterRestartReplay.body.replayed, true);
  assert.equal(afterRestartReplay.body.state.cashAdjustments.length, 4);
});
