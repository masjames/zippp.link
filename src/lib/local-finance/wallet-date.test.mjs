// Synthetic local HTTP regression. Uses a private temporary SQLite DB and ephemeral loopback port only.
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

const repoRoot = process.env.ZIPPP_REPO_ROOT ?? process.cwd();
const importFromRepo = (path) => import(pathToFileURL(join(repoRoot, path)).href);

async function withLocalFixture(run) {
  const names = ["NODE_ENV", "ZIPPP_LOCAL_FINANCE", "VERCEL", "CI"];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  process.env.NODE_ENV = "development";
  process.env.ZIPPP_LOCAL_FINANCE = "1";
  delete process.env.VERCEL;
  delete process.env.CI;
  const directory = await mkdtemp(join(tmpdir(), "zippp-08-03-red-"));
  let running;
  try {
    const { startLocalFinanceServer } = await importFromRepo("scripts/local-finance-server.mjs");
    const filename = join(directory, "fixtures.sqlite");
    running = await startLocalFinanceServer({ filename, port: 0 });
    let nextKey = 0;
    const request = async (path = "", body, session, key = `wallet-date-${++nextKey}`) => {
      const result = await fetch(running.url + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(session ? { Authorization: `Bearer ${session.token}`, "X-Space-Id": session.spaceId } : {}),
          ...(body === undefined ? {} : { "Idempotency-Key": key }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return { status: result.status, body: await result.json() };
    };
    const login = async (identity) => {
      const result = await request("/session", { identity });
      assert.equal(result.status, 200);
      return result.body;
    };
    const restart = async () => {
      await running.close();
      running = await startLocalFinanceServer({ filename, port: 0 });
    };
    await run({ request, login, restart, get url() { return running.url; } });
  } finally {
    await running?.close();
    await rm(directory, { recursive: true, force: true });
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}

const balances = (state) => state.accounts.map(({ id, balance }) => [id, balance]);
const accountByKind = (state, kind) => state.accounts.find((account) => account.kind === kind);

test("wallet rename preserves identity/balance, persists and replays idempotently", async () => {
  await withLocalFixture(async ({ request, login, restart }) => {
    let owner = await login("test-a");
    const other = await login("test-b");
    const before = (await request("", undefined, owner)).body;
    const wallet = accountByKind(before.state, "wallet");
    assert.ok(wallet);

    const rename = { type: "account.rename", input: {
      accountId: wallet.id, expectedName: wallet.name, name: "Travel wallet",
    } };
    const key = "wallet-rename-red-0001";
    const saved = await request("", rename, owner, key);
    assert.equal(saved.status, 200, `account.rename should succeed; got ${saved.body.code}`);
    const renamed = saved.body.state.accounts.find((account) => account.id === wallet.id);
    assert.deepEqual(renamed, { ...wallet, name: "Travel wallet" });
    assert.deepEqual(balances(saved.body.state), balances(before.state), "rename must not move or alter money");

    const replay = await request("", rename, owner, key);
    assert.equal(replay.status, 200);
    assert.equal(replay.body.replayed, true);
    assert.deepEqual(replay.body.state, saved.body.state);
    assert.equal((await request("", { ...rename, input: { ...rename.input, name: "Other name" } }, owner, key)).status, 409,
      "same idempotency key with a changed payload conflicts");

    const stale = await request("", { type: "account.rename", input: {
      accountId: wallet.id, expectedName: wallet.name, name: "Stale overwrite",
    } }, owner);
    assert.equal(stale.status, 409);
    assert.equal(stale.body.code, "ACCOUNT_CHANGED");
    assert.deepEqual((await request("", undefined, owner)).body.state, saved.body.state);
    assert.deepEqual((await request("", undefined, other)).body.state, before.state,
      "rename is scoped to the caller's local identity/Space");

    await restart();
    assert.equal((await request("", undefined, owner)).status, 401, "sessions are disposable across a server restart");
    owner = await login("test-a");
    const persisted = await request("", undefined, owner);
    assert.equal(persisted.status, 200);
    assert.deepEqual(persisted.body.state, saved.body.state);
    const persistedReplay = await request("", rename, owner, key);
    assert.equal(persistedReplay.status, 200);
    assert.equal(persistedReplay.body.replayed, true);
    assert.deepEqual(persistedReplay.body.state, saved.body.state);
  });
});

test("date-only correction is manual-expense-only, balance-neutral and legacy-compatible", async () => {
  await withLocalFixture(async ({ request, login, restart }) => {
    let owner = await login("test-a");
    const initial = (await request("", undefined, owner)).body.state;
    const wallet = accountByKind(initial, "wallet");
    const daily = accountByKind(initial, "bank");
    assert.ok(wallet && daily);

    const created = await request("", { type: "transaction.create", input: {
      title: "Manual period fixture", category: "Food", amount: 17_000,
      date: "2024-02-28", kind: "expense", accountId: wallet.id,
    } }, owner);
    assert.equal(created.status, 200);
    const manualId = created.body.entityId;
    const manual = created.body.state.transactions.find((tx) => tx.id === manualId);
    assert.equal(manual.kind, "expense");
    assert.equal(manual.receiptId, undefined);
    assert.equal(manual.statementKey, undefined);
    assert.equal(manual.billId, undefined);
    assert.equal(manual.nextBillId, undefined);
    const beforeCorrection = (await request("", undefined, owner)).body.state;

    const correction = { type: "transaction.edit", transactionId: manualId, input: {
      version: manual.version ?? 0, title: manual.title, category: manual.category,
      amount: manual.amount, accountId: manual.accountId, date: "2024-02-29",
    } };
    const correctionKey = "date-correction-red-001";
    const corrected = await request("", correction, owner, correctionKey);
    assert.equal(corrected.status, 200, `standalone manual expense date edit should work; got ${corrected.body.code}`);
    const correctedTx = corrected.body.state.transactions.find((tx) => tx.id === manualId);
    assert.equal(correctedTx.date, "2024-02-29", "valid leap day is accepted without timezone conversion");
    assert.equal(correctedTx.id, manualId);
    assert.equal(correctedTx.version, 1);
    assert.deepEqual(corrected.body.state.accounts, beforeCorrection.accounts,
      "date-only correction must not affect any wallet balance");
    assert.deepEqual(corrected.body.state.transactions.find((tx) => tx.id === manualId), {
      ...manual, date: "2024-02-29", version: 1,
    });

    const replay = await request("", correction, owner, correctionKey);
    assert.equal(replay.status, 200);
    assert.equal(replay.body.replayed, true);
    assert.deepEqual(replay.body.state, corrected.body.state);

    const invalidDate = await request("", { ...correction, input: { ...correction.input, version: 1, date: "2026-02-30" } }, owner);
    assert.equal(invalidDate.status, 400);
    const combinedEdit = await request("", { ...correction, input: {
      ...correction.input, version: 1, title: "Must not change with date", date: "2024-03-01",
    } }, owner);
    assert.equal(combinedEdit.status, 400, "date correction cannot smuggle a title edit");
    assert.deepEqual((await request("", undefined, owner)).body.state, corrected.body.state);

    await restart();
    owner = await login("test-a");
    assert.deepEqual((await request("", undefined, owner)).body.state, corrected.body.state,
      "date correction persists across service restart");
    const persistedReplay = await request("", correction, owner, correctionKey);
    assert.equal(persistedReplay.status, 200);
    assert.equal(persistedReplay.body.replayed, true);
    assert.deepEqual(persistedReplay.body.state, corrected.body.state);

    // Legacy clients omit `date`; edit still succeeds and leaves the corrected date intact.
    const legacyPayload = { type: "transaction.edit", transactionId: manualId, input: {
      version: 1, title: "Manual expense, legacy edit", category: manual.category,
      amount: manual.amount, accountId: manual.accountId,
    } };
    const legacyKey = "date-legacy-edit-001";
    const legacy = await request("", legacyPayload, owner, legacyKey);
    assert.equal(legacy.status, 200, `preexisting transaction.edit payload remains supported; got ${legacy.body.code}`);
    const legacyTx = legacy.body.state.transactions.find((tx) => tx.id === manualId);
    assert.equal(legacyTx.date, "2024-02-29", "omitting date must preserve it");
    assert.equal(legacyTx.version, 2);
    assert.deepEqual(legacy.body.state.accounts, beforeCorrection.accounts);
    const legacyReplay = await request("", legacyPayload, owner, legacyKey);
    assert.equal(legacyReplay.status, 200);
    assert.equal(legacyReplay.body.replayed, true);
    assert.deepEqual(legacyReplay.body.state, legacy.body.state);

    async function assertDateCorrectionRejected(tx, expectedCode = "TRANSACTION_DATE_UNSUPPORTED") {
      const before = (await request("", undefined, owner)).body.state;
      const attempt = await request("", { type: "transaction.edit", transactionId: tx.id, input: {
        version: tx.version ?? 0, title: tx.title, category: tx.category,
        amount: tx.amount, accountId: tx.accountId, date: "2024-03-01",
      } }, owner);
      assert.equal(attempt.status, 409, `date correction must reject ${tx.id}`);
      assert.equal(attempt.body.code, expectedCode);
      assert.deepEqual((await request("", undefined, owner)).body.state, before,
        `rejected date correction must write nothing (${tx.id})`);
    }

    // Receipt-approved expense is linked and therefore not date-correctable.
    const mock = await request("", { type: "receipt.mock", input: { accountId: wallet.id } }, owner);
    assert.equal(mock.status, 200);
    const receiptId = mock.body.entityId;
    const approved = await request("", { type: "receipt.approve", receiptId, input: {
      title: "Linked receipt fixture", amount: 3_000, date: "2024-03-10", accountId: wallet.id,
    } }, owner);
    assert.equal(approved.status, 200);
    const receiptTx = approved.body.state.transactions.find((tx) => tx.receiptId === receiptId);
    assert.ok(receiptTx);
    await assertDateCorrectionRejected(receiptTx);

    // Statement-imported expense carries a statementKey and is ineligible.
    const csv = "date,description,amount,category,currency\n2024-03-12,Statement fixture,-4000,Food,IDR";
    const preview = await request("/statement", {
      filename: "period.csv", base64: Buffer.from(csv).toString("base64"), accountId: wallet.id,
    }, owner);
    assert.equal(preview.status, 200);
    const imported = await request("", { type: "statement.import", input: { previewId: preview.body.id, selected: [1] } }, owner);
    assert.equal(imported.status, 200);
    const statementTx = imported.body.state.transactions.find((tx) => tx.statementKey);
    assert.ok(statementTx);
    await assertDateCorrectionRejected(statementTx);

    // Bill-linked payment expense is also ineligible.
    const bill = await request("", { type: "bill.create", input: {
      title: "Linked bill fixture", date: "2024-03-15", amount: 5_000, recurring: false, reminder: false,
    } }, owner);
    assert.equal(bill.status, 200);
    const payment = await request("", { type: "bill.pay", billId: bill.body.entityId, input: { accountId: wallet.id } }, owner);
    assert.equal(payment.status, 200);
    const billTx = payment.body.state.transactions.find((tx) => tx.billId === bill.body.entityId);
    assert.ok(billTx);
    await assertDateCorrectionRejected(billTx);

    // Income is not an eligible date correction, even when it is standalone.
    const income = await request("", { type: "transaction.create", input: {
      title: "Income fixture", amount: 2_000, date: "2024-02-28", kind: "income", accountId: wallet.id, category: "",
    } }, owner);
    assert.equal(income.status, 200);
    const incomeTx = income.body.state.transactions.find((tx) => tx.id === income.body.entityId);
    await assertDateCorrectionRejected(incomeTx);

    // Transfers remain categorically non-editable.
    const transfer = await request("", { type: "account.transfer", input: { fromId: wallet.id, toId: daily.id, amount: 1_000 } }, owner);
    assert.equal(transfer.status, 200);
    const transferTx = transfer.body.state.transactions.find((tx) => tx.id === transfer.body.entityId);
    await assertDateCorrectionRejected(transferTx, "TRANSFER_EDIT_UNSUPPORTED");
  });
});
