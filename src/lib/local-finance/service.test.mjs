import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { startLocalFinanceServer } from '../../../scripts/local-finance-server.mjs';
import { createLocalFinanceService, isLocalFinanceEnabled } from './service.ts';
import { demoLocalDate } from '../../../apps/expo-compat/src/demo-api.ts';
import { createLocalFinanceClient } from '../../../apps/expo-compat/src/local-finance-client.ts';
import { GET as localNextRoute } from '../../app/api/local-finance/route.ts';
import { POST as localStatementRoute } from '../../app/api/local-finance/statement/route.ts';

function setFixtureGateEnv(t, overrides) {
  for (const name of ['NODE_ENV', 'ZIPPP_LOCAL_FINANCE', 'VERCEL', 'CI']) {
    const previous = process.env[name];
    t.after(() => {
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
    if (overrides[name] === undefined) delete process.env[name];
    else process.env[name] = overrides[name];
  }
}

test('local fixture gate fails closed for production and deployment environments', async (t) => {
  assert.equal(isLocalFinanceEnabled({ NODE_ENV: 'production', ZIPPP_LOCAL_FINANCE: '1' }), false);
  assert.equal(isLocalFinanceEnabled({ NODE_ENV: 'development', ZIPPP_LOCAL_FINANCE: '1', VERCEL: '1' }), false);
  assert.equal(isLocalFinanceEnabled({ NODE_ENV: 'development', ZIPPP_LOCAL_FINANCE: '1', CI: 'true' }), false);
  assert.equal(isLocalFinanceEnabled({ NODE_ENV: 'development' }), false);
  setFixtureGateEnv(t, { NODE_ENV: 'development', ZIPPP_LOCAL_FINANCE: '1', CI: 'true' });
  assert.throws(() => createLocalFinanceService('/tmp/must-not-be-created.sqlite'), /LOCAL_FINANCE_DISABLED/);
  assert.equal((await localNextRoute(new Request('http://127.0.0.1/api/local-finance'))).status, 404);
  assert.equal((await localStatementRoute(new Request('http://127.0.0.1/api/local-finance/statement', { method: 'POST' }))).status, 404);
});

test('local financial workflows persist through HTTP with review, retries and identity/Space isolation', async (t) => {
  // Only the fixture test process opts in; the deployed handler still rejects CI/VERCEL.
  setFixtureGateEnv(t, { NODE_ENV: 'development', ZIPPP_LOCAL_FINANCE: '1' });
  const directory = await mkdtemp(join(tmpdir(), 'zippp-finance-test-'));
  let running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
  try {
    const send = async (path = '', body, session, key = randomUUID(), extra = {}) => {
      const result = await fetch(running.url + path, {
        method: body ? 'POST' : 'GET', headers: {
          'Content-Type': 'application/json', 'Idempotency-Key': key,
          ...(session ? { Authorization: `Bearer ${session.token}`, 'X-Space-Id': session.spaceId } : {}), ...extra,
        }, ...(body ? { body: JSON.stringify(body) } : {}),
      });
      return { status: result.status, body: await result.json() };
    };
    const login = async (identity) => {
      const result = await send('/session', { identity }); assert.equal(result.status, 200); return result.body;
    };
    let a = await login('test-a'); const b = await login('test-b');
    assert.equal((await send()).status, 401);
    assert.equal((await send('/session', { identity: '__proto__' })).status, 401);
    assert.equal((await send('', undefined, a, undefined, { 'X-Space-Id': b.spaceId })).status, 403);
    assert.equal((await send('/session', { identity: 'test-a' }, undefined, undefined, { Origin: 'https://evil.example' })).status, 403);
    const initial = (await send('', undefined, a)).body.state;
    const input = { title: 'Synthetic lunch', category: 'Food', amount: 12500, date: demoLocalDate(), kind: 'expense', accountId: 'daily' };
    const command = { type: 'transaction.create', input };
    const key = randomUUID();
    const saved = await send('', command, a, key);
    assert.equal(saved.status, 200);
    assert.equal(saved.body.state.accounts[0].balance, initial.accounts[0].balance - 12500);
    assert.equal(saved.body.state.transactions.length, initial.transactions.length + 1);
    const duplicates = await Promise.all(Array.from({ length: 6 }, () => send('', command, a, key)));
    assert.ok(duplicates.every((r) => r.status === 200 && r.body.replayed && r.body.state.transactions.length === initial.transactions.length + 1));
    assert.equal((await send('', { ...command, input: { ...input, amount: 15000 } }, a, key)).status, 409);
    for (const invalid of [{ amount: 0 }, { amount: -1 }, { amount: 1.5 }, { amount: Number.MAX_SAFE_INTEGER }, { amount: '12' }, { date: '2026-02-30' }, { title: '' }, { accountId: 'foreign-account' }, { kind: 'transfer' }, { owner: 'test-b' }]) {
      assert.ok((await send('', { type: 'transaction.create', input: { ...input, ...invalid } }, a)).status >= 400);
    }
    assert.deepEqual((await send('', undefined, b)).body.state, initial);
    const mock = await send('', { type: 'receipt.mock', input: { accountId: 'daily' } }, a);
    assert.equal(mock.status, 200);
    assert.equal(mock.body.state.transactions.length, saved.body.state.transactions.length);
    assert.equal(mock.body.state.accounts[0].balance, saved.body.state.accounts[0].balance);
    const receiptId = mock.body.entityId;
    assert.equal(mock.body.state.receipts[0].status, 'pending');
    assert.equal(mock.body.state.receipts[0].source, 'mock');
    const corrected = { title: 'Corrected synthetic groceries', amount: 93000, date: demoLocalDate(), accountId: 'wallet' };
    assert.equal((await send('', { type: 'receipt.update', receiptId, input: corrected }, b)).status, 404);
    const review = await send('', { type: 'receipt.update', receiptId, input: corrected }, a);
    assert.equal(review.body.state.transactions.length, saved.body.state.transactions.length);
    const approval = { type: 'receipt.approve', receiptId, input: corrected };
    const approvalKey = randomUUID();
    const accepted = await send('', approval, a, approvalKey);
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.state.transactions.length, saved.body.state.transactions.length + 1);
    assert.equal(accepted.body.state.transactions[0].amount, 93000);
    assert.equal(accepted.body.state.accounts[1].balance, initial.accounts[1].balance - 93000);
    assert.equal((await send('', approval, a, approvalKey)).body.state.transactions.length, accepted.body.state.transactions.length);
    assert.equal((await send('', approval, a)).body.state.transactions.length, accepted.body.state.transactions.length);
    assert.equal((await send('', { ...approval, input: { ...corrected, amount: 94000 } }, a)).status, 409);
    assert.equal((await send('', { type: 'receipt.discard', receiptId }, a)).status, 409);
    // New client session represents an application restart.
    a = await login('test-a');
    assert.deepEqual((await send('', undefined, a)).body.state, accepted.body.state);
    await running.close();
    running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
    assert.equal((await send('', undefined, a)).status, 401);
    a = await login('test-a');
    assert.deepEqual((await send('', undefined, a)).body.state, accepted.body.state);
    assert.equal((await send('', command, a, key)).body.state.transactions.length, accepted.body.state.transactions.length);
    assert.equal((await send('', approval, a, approvalKey)).body.state.transactions.length, accepted.body.state.transactions.length);
    const reset = await send('', { type: 'fixtures.reset' }, a);
    assert.equal(reset.body.state.receipts.length, 0);
    const afterReset = await send('', { type: 'receipt.mock', input: { accountId: 'daily' } }, a);
    assert.notEqual(afterReset.body.entityId, receiptId, 'reset cannot reuse receipt IDs from a prior approval');
    assert.equal((await send('', approval, a)).status, 404);

    // Exercise the exact Expo HTTP client when the server commits but its response is lost.
    const values = new Map();
    const storage = { getItem: async (key) => values.get(key) ?? null,
      setItem: async (key, value) => { values.set(key, value); }, removeItem: async (key) => { values.delete(key); } };
    let client = createLocalFinanceClient('test-a', storage, randomUUID, running.url);
    const beforeLoss = await client.read();
    const originalFetch = globalThis.fetch;
    let lost = false;
    globalThis.fetch = async (...args) => {
      const result = await originalFetch(...args);
      if (!lost && args[0] === running.url && args[1]?.method === 'POST') { lost = true; throw new Error('Synthetic lost response'); }
      return result;
    };
    try { await assert.rejects(client.submit(command), /Synthetic lost response/); }
    finally { globalThis.fetch = originalFetch; }
    assert.ok(await client.pending());
    await assert.rejects(client.submit(command), /PENDING_DELIVERY/);
    client = createLocalFinanceClient('test-a', storage, randomUUID, running.url);
    const { snapshot: recovered, command: retriedCommand } = await client.retry();
    assert.deepEqual(retriedCommand, command);
    assert.equal(recovered.state.transactions.length, beforeLoss.state.transactions.length + 1);
    assert.equal(recovered.replayed, true);
    assert.equal(await client.pending(), null);
    await assert.rejects(client.submit({ ...command, input: { ...command.input, amount: 0 } }), { status: 400 });
    assert.equal(await client.pending(), null, 'a definitive rejection leaves nothing to retry');
    const checked = await client.retry();
    assert.equal(checked.command, undefined);
    assert.equal(checked.snapshot.revision, recovered.revision);
    assert.deepEqual(checked.snapshot.state, recovered.state);
    const otherClient = createLocalFinanceClient('test-b', storage, randomUUID, running.url);
    assert.deepEqual((await otherClient.read()).state, initial);

    const createAccount = { type: 'account.create', input: { name: 'Transfer fixture', kind: 'wallet', balance: 100 } };
    const createKey = randomUUID();
    const created = await send('', createAccount, a, createKey);
    assert.equal(created.status, 200);
    const fromId = created.body.entityId;
    assert.equal(created.body.state.accounts.find(account => account.id === fromId).balance, 100);
    assert.deepEqual(created.body.state.transactions, recovered.state.transactions, 'opening balance is not income');
    assert.deepEqual((await send('', createAccount, a, createKey)).body.state, created.body.state);
    for (const input of [{ balance: -1 }, { balance: 1.5 }, { balance: '10' }, { name: '   ' }, { kind: 'unknown' }]) {
      assert.equal((await send('', { ...createAccount, input: { ...createAccount.input, ...input } }, a)).status, 400);
    }

    const transfer = { type: 'account.transfer', input: { fromId, toId: 'savings', amount: 80 } };
    const secondUser = await login('test-b');
    assert.equal((await send('', transfer, secondUser)).status, 404);
    assert.equal((await send('', { ...transfer, input: { ...transfer.input, toId: fromId } }, a)).status, 400);
    assert.equal((await send('', { ...transfer, input: { ...transfer.input, amount: 0 } }, a)).status, 400);
    const transferKeys = [randomUUID(), randomUUID()];
    const concurrent = await Promise.all(transferKeys.map(key => send('', transfer, a, key)));
    assert.deepEqual(concurrent.map(result => result.status).sort(), [200, 409]);
    const winningIndex = concurrent.findIndex(result => result.status === 200);
    const moved = concurrent[winningIndex].body;
    const total = state => state.accounts.reduce((sum, account) => sum + account.balance, 0);
    assert.equal(total(moved.state), total(created.body.state));
    assert.equal(moved.state.accounts.find(account => account.id === fromId).balance, 20);
    assert.equal(moved.state.accounts.find(account => account.id === 'savings').balance,
      created.body.state.accounts.find(account => account.id === 'savings').balance + 80);
    assert.equal(moved.state.transactions.length, created.body.state.transactions.length + 1);
    assert.deepEqual(moved.state.transactions.filter(transaction => transaction.kind !== 'transfer'), created.body.state.transactions);
    assert.deepEqual(moved.state.transactions[0], {
      id: moved.entityId, title: 'transfer', category: 'transfer', kind: 'transfer',
      accountId: fromId, toAccountId: 'savings', amount: 80, date: demoLocalDate(),
    });
    assert.deepEqual((await send('', undefined, secondUser)).body.state, initial);
    await running.close();
    running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
    a = await login('test-a');
    const replay = await send('', transfer, a, transferKeys[winningIndex]);
    assert.equal(replay.body.replayed, true);
    assert.equal(replay.body.revision, moved.revision);
    assert.deepEqual(replay.body.state, moved.state);

    const receipt = moved.state.receipts.find(item => item.status === 'pending');
    const { title, amount, date, accountId } = receipt;
    const accept = { type: 'receipt.approve', receiptId: receipt.id, input: { title, amount, date, accountId } };
    const approved = await send('', accept, a);
    assert.equal(approved.status, 200);
    const transactionId = approved.body.state.transactions[0].id;
    assert.equal(approved.body.state.receipts.find(item => item.id === receipt.id).transactionId, transactionId);
    const edit = { type: 'transaction.edit', transactionId, input: {
      version: 0, title: 'Reclassified mock expense', category: 'Food', amount: 3000, accountId: 'wallet',
    } };
    const editKey = randomUUID();
    const stranger = await login('test-b');
    assert.equal((await send('', edit, stranger)).status, 404);
    const edited = await send('', edit, a, editKey);
    assert.equal(edited.status, 200);
    const changed = edited.body.state.transactions[0];
    assert.equal(changed.receiptId, receipt.id);
    assert.equal(changed.version, 1);
    assert.equal(changed.date, date);
    assert.deepEqual(edited.body.state.receipts, approved.body.state.receipts);
    assert.deepEqual(edited.body.state.accounts, moved.state.accounts.map(account =>
      account.id === 'wallet' ? { ...account, balance: account.balance - 3000 } : account));
    assert.deepEqual((await send('', edit, a, editKey)).body.state, edited.body.state);
    assert.equal((await send('', edit, a)).status, 409, 'stale editor cannot overwrite a correction');

    const undo = { type: 'transaction.undo', transactionId, input: { version: 1 } };
    assert.equal((await send('', { ...undo, input: { version: 0 } }, a)).status, 409);
    assert.equal((await send('', undo, stranger)).status, 404);
    const undoKey = randomUUID();
    const undone = await send('', undo, a, undoKey);
    assert.equal(undone.status, 200);
    assert.deepEqual(undone.body.state.accounts, moved.state.accounts);
    assert.deepEqual(undone.body.state.transactions, moved.state.transactions);
    assert.deepEqual(undone.body.state.receipts, approved.body.state.receipts);
    assert.deepEqual((await send('', accept, a)).body.state, undone.body.state, 'approval replay does not restore an undone expense');
    assert.equal((await send('', undo, a)).status, 404);

    const originalTransferId = moved.entityId;
    const undoTransfer = { type: 'transaction.undo', transactionId: originalTransferId, input: { version: 0 } };
    const drained = await send('', { type: 'account.transfer', input: {
      fromId: 'savings', toId: 'daily', amount: undone.body.state.accounts.find(account => account.id === 'savings').balance,
    } }, a);
    assert.equal(drained.status, 200);
    assert.equal((await send('', undoTransfer, a)).status, 409);
    assert.deepEqual((await send('', undefined, a)).body.state, drained.body.state);
    assert.equal((await send('', { ...undoTransfer, transactionId: drained.body.entityId }, a)).status, 200);
    const transferUndone = await send('', undoTransfer, a);
    assert.equal(transferUndone.status, 200);
    assert.deepEqual(transferUndone.body.state.accounts, created.body.state.accounts);

    await running.close();
    running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
    a = await login('test-a');
    const undoReplay = await send('', undo, a, undoKey);
    assert.equal(undoReplay.body.replayed, true);
    assert.deepEqual(undoReplay.body.state, transferUndone.body.state);

    const cycle = await send('', { type: 'cashflow.cycle', input: { day: 17 } }, a);
    assert.equal(cycle.status, 200);
    assert.equal(cycle.body.state.settings.cycleDay, 17);
    for (const day of [0, 29, 2.5, '17']) {
      assert.equal((await send('', { type: 'cashflow.cycle', input: { day } }, a)).status, 400);
    }
    const newBill = { type: 'bill.create', input: { title: 'Monthly fixture', date: '2027-01-31', amount: 24000, recurring: true, reminder: true } };
    assert.equal((await send('', { ...newBill, input: { ...newBill.input, date: '2027-02-29' } }, a)).status, 400);
    const bill = await send('', newBill, a);
    assert.equal(bill.status, 200);
    assert.deepEqual(bill.body.state.accounts, cycle.body.state.accounts);
    assert.deepEqual(bill.body.state.transactions, cycle.body.state.transactions);
    const editBill = { type: 'bill.edit', billId: bill.body.entityId,
      input: { ...newBill.input, version: 0, title: 'Updated monthly fixture', amount: 31000, reminder: false } };
    assert.equal((await send('', editBill)).status, 401);
    assert.equal((await send('', editBill, await login('test-b'))).status, 404);
    for (const invalid of [{ version: -1 }, { date: '2027-02-29' }, { amount: 0 }, { recurring: 'false' }]) {
      assert.equal((await send('', { ...editBill, input: { ...editBill.input, ...invalid } }, a)).status, 400);
    }
    const billEditKey = randomUUID();
    const updated = await send('', editBill, a, billEditKey);
    assert.equal(updated.status, 200);
    assert.equal(updated.body.entityId, bill.body.entityId);
    const editedBill = updated.body.state.bills.find(item => item.id === bill.body.entityId);
    assert.equal(editedBill.version, 1);
    assert.equal(editedBill.title, 'Updated monthly fixture');
    assert.equal(editedBill.amount, 31000);
    assert.equal(editedBill.reminder, false);
    const upcoming = state => state.bills.filter(item => !item.paid).reduce((sum, item) => sum + item.amount, 0);
    assert.equal(upcoming(updated.body.state) - upcoming(bill.body.state), 7000);
    assert.deepEqual(updated.body.state.accounts, bill.body.state.accounts);
    assert.deepEqual(updated.body.state.transactions, bill.body.state.transactions);
    assert.equal((await send('', editBill, a)).body.code, 'BILL_CHANGED');
    const billPay = { type: 'bill.pay', billId: bill.body.entityId, input: { accountId: 'wallet', version: 1 } };
    assert.equal((await send('', { ...billPay, input: { ...billPay.input, version: 0 } }, a)).body.code, 'BILL_CHANGED');
    assert.equal((await send('', billPay, await login('test-b'))).status, 404);
    const billKeys = [randomUUID(), randomUUID()];
    const payments = await Promise.all(billKeys.map(key => send('', billPay, a, key)));
    assert.deepEqual(payments.map(result => result.status).sort(), [200, 409]);
    const paidIndex = payments.findIndex(result => result.status === 200);
    const paid = payments[paidIndex].body;
    const payment = paid.state.transactions[0];
    assert.equal(payment.billId, bill.body.entityId);
    assert.equal(payment.amount, 31000);
    assert.equal(payment.date, demoLocalDate());
    assert.equal(paid.state.accounts.find(account => account.id === 'wallet').balance,
      bill.body.state.accounts.find(account => account.id === 'wallet').balance - 31000);
    assert.equal(paid.state.transactions.length, bill.body.state.transactions.length + 1);
    const nextBill = paid.state.bills.find(item => item.id === payment.nextBillId);
    assert.equal(nextBill.date, '2027-02-28');
    assert.equal(nextBill.paid, false);
    assert.equal(nextBill.reminder, false);
    assert.equal((await send('', editBill, a)).body.code, 'BILL_ALREADY_PAID');
    const feb = await send('', { ...billPay, billId: nextBill.id, input: { ...billPay.input, version: 0 } }, a);
    assert.equal(feb.status, 200);
    const march = feb.body.state.bills.find(item => item.id === feb.body.state.transactions[0].nextBillId);
    assert.equal(march.date, '2027-03-31');
    const undoJanuary = { type: 'transaction.undo', transactionId: payment.id, input: { version: 0 } };
    assert.equal((await send('', undoJanuary, a)).status, 409);
    assert.equal((await send('', { ...undoJanuary, transactionId: feb.body.entityId }, a)).status, 200);
    const reopened = await send('', undoJanuary, a);
    assert.equal(reopened.status, 200);
    assert.deepEqual(reopened.body.state, updated.body.state);
    await running.close();
    running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
    a = await login('test-a');
    const paymentReplay = await send('', billPay, a, billKeys[paidIndex]);
    assert.equal(paymentReplay.body.replayed, true);
    assert.deepEqual(paymentReplay.body.state, reopened.body.state);
    const billEditReplay = await send('', editBill, a, billEditKey);
    assert.equal(billEditReplay.body.replayed, true);
    assert.deepEqual(billEditReplay.body.state, reopened.body.state);

    const legacyBill = reopened.body.state.bills.find(item => item.id === 'bill-1');
    const legacyEdit = { type: 'bill.edit', billId: legacyBill.id, input: {
      version: 0, title: legacyBill.title, date: legacyBill.date, amount: legacyBill.amount + 1000,
      recurring: false, reminder: true,
    } };
    assert.equal((await send('', { ...legacyEdit, input: { ...legacyEdit.input, recurring: true } }, a)).status, 400);
    const changedLegacy = await send('', legacyEdit, a);
    assert.equal(changedLegacy.status, 200);
    assert.equal(changedLegacy.body.state.bills.find(item => item.id === legacyBill.id).date, legacyBill.date);

    const updateGoal = { type: 'goal.update', input: { name: 'Safety cushion', target: 4100000 } };
    for (const input of [{}, { name: ' ' }, { target: 0 }, { target: 1.5 }, { accountId: 'wallet' }]) {
      assert.equal((await send('', { ...updateGoal, input }, a)).status, 400);
    }
    const updatedGoal = await send('', updateGoal, a);
    assert.equal(updatedGoal.status, 200);
    assert.deepEqual(updatedGoal.body.state.goal, { ...updateGoal.input, accountId: 'savings' });
    assert.deepEqual(updatedGoal.body.state.accounts, reopened.body.state.accounts);
    assert.deepEqual(updatedGoal.body.state.transactions, reopened.body.state.transactions);
    const renamedGoal = await send('', { ...updateGoal, input: { name: 'Household cushion' } }, a);
    assert.equal(renamedGoal.body.state.goal.target, 4100000);

    const goalMove = { type: 'goal.contribute', input: { fromId, amount: 60 } };
    const otherOwner = await login('test-b');
    assert.equal((await send('', goalMove, otherOwner)).status, 404);
    assert.equal((await send('', { ...goalMove, input: { fromId: 'savings', amount: 1 } }, a)).status, 400);
    assert.equal((await send('', { ...goalMove, input: { fromId, amount: 101 } }, a)).status, 409);
    const moveKey = randomUUID();
    const savedGoal = await send('', goalMove, a, moveKey);
    assert.equal(savedGoal.status, 200);
    const ledger = savedGoal.body.state;
    assert.equal(ledger.accounts.find(item => item.id === fromId).balance, 40);
    assert.equal(ledger.accounts.find(item => item.id === 'savings').balance,
      renamedGoal.body.state.accounts.find(item => item.id === 'savings').balance + 60);
    assert.equal(total(ledger), total(renamedGoal.body.state));
    assert.deepEqual(ledger.transactions.slice(1), renamedGoal.body.state.transactions);
    assert.equal(ledger.transactions[0].kind, 'transfer');
    assert.equal(ledger.transactions[0].toAccountId, 'savings');
    assert.deepEqual((await send('', undefined, otherOwner)).body.state, initial);
    await running.close();
    running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
    a = await login('test-a');
    const goalReplay = await send('', goalMove, a, moveKey);
    assert.equal(goalReplay.body.replayed, true);
    assert.deepEqual(goalReplay.body.state, ledger);
    const goalUndo = await send('', { type: 'transaction.undo', transactionId: savedGoal.body.entityId, input: { version: 0 } }, a);
    assert.equal(goalUndo.status, 200);
    assert.deepEqual(goalUndo.body.state, renamedGoal.body.state);

    const preference = (key, value) => ({ type: 'settings.update', input: { key, value } });
    for (const [key, value] of [['cycleDay', 4], ['coaching', 'true'], ['notifications', 1], ['language', 'fr']]) {
      assert.equal((await send('', preference(key, value), a)).status, 400);
    }
    const coaching = { type: 'coaching.respond', input: { choice: 'helpful' } };
    assert.equal((await send('', coaching, a)).status, 409);
    const enabled = await send('', preference('coaching', true), a);
    assert.equal(enabled.body.state.settings.coaching, true);
    assert.equal((await send('', preference('coaching', true), a)).body.revision, enabled.body.revision);
    assert.equal((await send('', preference('notifications', true), a)).status, 200);
    assert.equal((await send('', preference('language', 'id'), a)).status, 200);
    assert.equal((await send('', { ...coaching, input: { choice: 'unexpected' } }, a)).status, 400);
    assert.equal((await send('', coaching, a)).status, 200);
    const checkIn = { type: 'wellbeing.checkin', input: { answer: 'concern' } };
    assert.equal((await send('', { ...checkIn, input: { answer: 'unrestricted reflection' } }, a)).status, 400);
    const checkInKey = randomUUID();
    const checkedIn = await send('', checkIn, a, checkInKey);
    assert.equal(checkedIn.status, 200);
    assert.deepEqual(checkedIn.body.state.settings, { ...goalUndo.body.state.settings, coaching: true, notifications: true, language: 'id' });
    assert.deepEqual(checkedIn.body.state.coachingChoices, ['helpful']);
    assert.deepEqual(checkedIn.body.state.checkIns, ['concern']);
    assert.deepEqual(checkedIn.body.state.accounts, goalUndo.body.state.accounts);
    assert.deepEqual(checkedIn.body.state.transactions, goalUndo.body.state.transactions);
    assert.deepEqual((await send('', undefined, await login('test-b'))).body.state, initial);
    await running.close();
    running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
    a = await login('test-a');
    const reflected = await send('', checkIn, a, checkInKey);
    assert.equal(reflected.body.replayed, true);
    assert.deepEqual(reflected.body.state, checkedIn.body.state);

    const upload = (content, filename = 'statement.csv', accountId = 'daily') => ({
      filename, base64: Buffer.from(content).toString('base64'), accountId,
    });
    const csv = upload([
      'date,description,amount,category,currency',
      '2026-11-22,Synthetic refund,12000,Other,IDR',
      '2026-11-22,Synthetic statement lunch,-3000,Food,IDR',
      '2026-11-22,Synthetic statement lunch,-3000,Food,IDR',
      '2026-02-30,Invalid date,100,,IDR',
      '2026-11-22,Unexpected currency,200,,USD',
    ].join('\n'));
    const statement = (previewId, selected) => ({ type: 'statement.import', input: { previewId, selected } });
    const another = await login('test-b');
    assert.equal((await send('/statement', csv)).status, 401);
    assert.equal((await send('/statement', csv, a, undefined, { 'X-Space-Id': another.spaceId })).status, 403);
    const preview = await send('/statement', csv, a);
    assert.equal(preview.status, 200);
    assert.deepEqual(preview.body.rows.map(({ kind, amount, duplicate }) => ({ kind, amount, duplicate })), [
      { kind: 'income', amount: 12000, duplicate: false },
      { kind: 'expense', amount: 3000, duplicate: false },
      { kind: 'expense', amount: 3000, duplicate: true },
    ]);
    assert.deepEqual(preview.body.invalidRows, [4, 5]);
    assert.deepEqual((await send('', undefined, a)).body.state, reflected.body.state);
    assert.equal((await send('', statement(preview.body.id, [1, 2]), another)).status, 409);
    for (const selection of [[], [1, 1], [1, 3], [4]]) {
      assert.equal((await send('', statement(preview.body.id, selection), a)).status, 400);
    }
    const importKey = randomUUID();
    const commandToImport = statement(preview.body.id, [1, 2]);
    const imported = await send('', commandToImport, a, importKey);
    assert.equal(imported.status, 200);
    assert.equal(total(imported.body.state), total(reflected.body.state) + 9000);
    assert.equal(imported.body.state.transactions.length, reflected.body.state.transactions.length + 2);
    assert.deepEqual((await send('', undefined, another)).body.state, initial);
    assert.equal((await send('', commandToImport, a)).status, 409);
    await running.close();
    running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
    a = await login('test-a');
    assert.equal((await send('', commandToImport, a, importKey)).body.replayed, true);
    assert.deepEqual((await send('', undefined, a)).body.state, imported.body.state);
    assert.deepEqual((await send('/statement', csv, a)).body.rows.map((row) => row.duplicate), [true, true, true]);
    assert.deepEqual((await send('/statement', { ...csv, accountId: 'wallet' }, a)).body.rows.map((row) => row.duplicate), [false, false, true]);
    const refund = imported.body.state.transactions.find((row) => row.title === 'Synthetic refund');
    const correctedImport = await send('', { type: 'transaction.edit', transactionId: refund.id, input: {
      title: 'Corrected synthetic refund', category: 'Other', amount: 13000, accountId: 'daily', version: 0,
    } }, a);
    assert.equal(correctedImport.status, 200);
    assert.equal((await send('/statement', csv, a)).body.rows[0].duplicate, true);
    assert.equal((await send('', { type: 'transaction.undo', transactionId: refund.id, input: { version: 1 } }, a)).status, 200);
    assert.equal((await send('/statement', csv, a)).body.rows[0].duplicate, false);

    const workbook = await readFile(new URL('./fixtures/synthetic-statement.xlsx', import.meta.url));
    const xlsx = await send('/statement', upload(workbook, 'statement.xlsx'), a);
    assert.equal(xlsx.status, 200);
    assert.deepEqual(xlsx.body.rows, [{ index: 1, title: 'Synthetic workbook income', amount: 17000,
      date: '2026-11-22', kind: 'income', category: '', duplicate: false }]);
    // A manual write after preview can invalidate the review. Reject the whole selection.
    const stale = await send('/statement', upload([
      'date,description,amount',
      '2026-11-22,Still new,19000',
      '2026-11-22,Synthetic workbook income,17000',
    ].join('\n')), a);
    const workbookRow = xlsx.body.rows[0];
    const manualMatch = await send('', { type: 'transaction.create', input: {
      title: workbookRow.title, kind: workbookRow.kind, amount: workbookRow.amount,
      date: workbookRow.date, category: '', accountId: 'daily',
    } }, a);
    assert.equal(manualMatch.status, 200);
    const conflict = await send('', statement(stale.body.id, [1, 2]), a);
    assert.equal(conflict.status, 409);
    assert.equal(conflict.body.code, 'STATEMENT_DUPLICATES_CHANGED');
    assert.deepEqual((await send('', undefined, a)).body.state, manualMatch.body.state);
    assert.equal((await send('/statement', upload(['date,description,amount',
      ...Array.from({ length: 101 }, (_, index) => `2026-11-22,Row ${index},100`),
    ].join('\n')), a)).status, 400);
    assert.equal((await send('/statement', upload('date,description,debit\n2026-11-22,Unknown format,100'), a)).status, 400);

    const beforeOnboarding = (await send('', undefined, a)).body;
    assert.equal(beforeOnboarding.state.settings.onboardingComplete, false);
    const onboarding = { type: 'onboarding.complete', input: { name: 'Sample cash', kind: 'cash', balance: 1234 } };
    assert.equal((await send('', onboarding)).status, 401);
    assert.equal((await send('', { ...onboarding, input: { ...onboarding.input, balance: -1 } }, a)).status, 400);
    assert.equal((await send('', { ...onboarding, input: { ...onboarding.input, kind: 'savings' } }, a)).status, 400);
    assert.equal((await send('', undefined, a)).body.revision, beforeOnboarding.revision);
    const onboardingKey = randomUUID();
    const completed = (await send('', onboarding, a, onboardingKey)).body;
    assert.equal(completed.state.settings.onboardingComplete, true);
    assert.equal(completed.revision, beforeOnboarding.revision + 1);
    assert.deepEqual(completed.state.accounts.slice(0, -1), beforeOnboarding.state.accounts);
    assert.deepEqual(completed.state.accounts.at(-1), { id: completed.entityId, ...onboarding.input });
    assert.deepEqual(completed.state.transactions, beforeOnboarding.state.transactions);
    assert.deepEqual((await send('', undefined, await login('test-b'))).body.state, initial);
    assert.equal((await send('', onboarding, a)).status, 409);
    assert.equal((await send('', { type: 'onboarding.complete' }, a)).body.revision, completed.revision);

    const sample = (await send('', { type: 'onboarding.complete' }, await login('test-b'))).body;
    assert.deepEqual(sample.state, { ...initial, settings: { ...initial.settings, onboardingComplete: true } });
    await running.close();
    running = await startLocalFinanceServer({ filename: join(directory, 'fixtures.sqlite'), port: 0 });
    a = await login('test-a');
    assert.deepEqual((await send('', undefined, a)).body.state, completed.state);
    assert.equal((await send('', onboarding, a, onboardingKey)).body.replayed, true);
    assert.deepEqual((await send('', undefined, await login('test-b'))).body.state, sample.state);
  } finally {
    await running.close(); await rm(directory, { recursive: true, force: true });
  }
});
