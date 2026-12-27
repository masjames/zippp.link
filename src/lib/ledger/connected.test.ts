import test from "node:test";
import assert from "node:assert/strict";
import { mutateLedger, readLedger, type LedgerIO } from "./connected.ts";
import { emptyLedgerState, parseWorkbook, serializeWorkbook, TABS, type TabKey, type Workbook } from "./sheet-format.ts";

/** In-memory Sheet: stores what a RAW write would store, returns it on read. */
function fakeSheet(initial = serializeWorkbook(emptyLedgerState(), 0, "", [])) {
  let tabs: Partial<Record<TabKey, unknown[][]>> = structuredClone(initial);
  const io: LedgerIO & { writes: number; external: (fn: (t: typeof tabs) => void) => void; tabs: () => typeof tabs } = {
    writes: 0,
    async read() { return structuredClone(tabs); },
    async readRevision() { return Number((tabs.settings ?? []).find((r) => r[0] === "revision")?.[1] ?? 0); },
    async write(next: Workbook, prev) {
      io.writes++;
      const copy = structuredClone(next) as Partial<Record<TabKey, unknown[][]>>;
      for (const k of Object.keys(TABS) as TabKey[]) {
        const rows = copy[k]!;
        while (rows.length < (prev[k] ?? 0)) rows.push(TABS[k].headers.map(() => ""));
      }
      tabs = copy;
    },
    external(fn) { fn(tabs); },
    tabs: () => tabs,
  };
  return io;
}
const key = (n: number) => `idem-key-${String(n).padStart(4, "0")}`;
const today = new Date().toISOString().slice(0, 10);
const now = new Date();
const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

test("onboarding, expense and replay round-trip through the Sheet tabs", async () => {
  const io = fakeSheet();
  const a = await mutateLedger(io, "user-a", key(1), { type: "onboarding.complete", input: { name: "Main bank", kind: "bank", balance: 500000 } });
  const accountId = a.state.accounts[0].id;
  const b = await mutateLedger(io, "user-a", key(2), { type: "transaction.create", input: { title: "Lunch", amount: 42000, date: localToday, accountId, category: "Food", kind: "expense" } });
  assert.equal(b.revision, 2);
  const replay = await mutateLedger(io, "user-a", key(2), { type: "transaction.create", input: { title: "Lunch", amount: 42000, date: localToday, accountId, category: "Food", kind: "expense" } });
  assert.equal(replay.replayed, true);
  assert.equal(io.writes, 2);
  const read = await readLedger(io);
  assert.equal(read.state.transactions.length, 1);
  assert.equal(read.state.accounts[0].balance, 458000);
  assert.equal(read.state.settings.onboardingComplete, true);
  assert.equal(io.tabs().transactions![1][3], "Lunch");
  void today;
});

test("cash adjustment is rejected by the shared connected reducer before writing", async () => {
  const io = fakeSheet();
  await assert.rejects(mutateLedger(io, "u", key(1), { type: "cash.adjust", input: {
    accountId: "cash", expectedBalance: 100, countedBalance: 200,
  } }), { message: "UNKNOWN_COMMAND" });
  assert.equal(io.writes, 0);
});

test("same key with a different command conflicts and writes nothing", async () => {
  const io = fakeSheet();
  await mutateLedger(io, "u", key(1), { type: "settings.update", input: { key: "coaching", value: true } });
  await assert.rejects(mutateLedger(io, "u", key(1), { type: "settings.update", input: { key: "coaching", value: false } }), { message: "IDEMPOTENCY_CONFLICT" });
  assert.equal(io.writes, 1);
});

test("fake receipts and fixture resets are refused; a photo receipt has empty fields", async () => {
  const io = fakeSheet();
  const a = await mutateLedger(io, "u", key(1), { type: "onboarding.complete", input: { name: "Cash", kind: "cash", balance: 0 } });
  await assert.rejects(mutateLedger(io, "u", key(2), { type: "receipt.mock", input: { accountId: a.state.accounts[0].id } }), { message: "UNKNOWN_COMMAND" });
  await assert.rejects(mutateLedger(io, "u", key(3), { type: "fixtures.reset" }), { message: "UNKNOWN_COMMAND" });
  const p = await mutateLedger(io, "u", key(4), { type: "receipt.photo", input: { accountId: a.state.accounts[0].id, photoFileId: "driveFile_12345" } });
  assert.deepEqual({ ...p.state.receipts[0], id: "x" }, { id: "x", title: "", amount: 0, status: "pending", date: "", accountId: a.state.accounts[0].id, source: "photo", photoUri: "drive:driveFile_12345" });
  assert.equal(p.state.transactions.length, 0);
});

test("a concurrent edit elsewhere stops the write; serialized calls do not lose updates", async () => {
  const io = fakeSheet();
  const realRead = io.readRevision.bind(io);
  io.readRevision = async () => (await realRead()) + 1;
  await assert.rejects(mutateLedger(io, "u", key(1), { type: "cashflow.cycle", input: { day: 5 } }), { message: "LEDGER_CHANGED" });
  assert.equal(io.writes, 0);
  io.readRevision = realRead;
  await Promise.all([1, 2, 3].map((n) => mutateLedger(io, "u", key(10 + n), { type: "wellbeing.checkin", input: { answer: "steady" } })));
  assert.equal((await readLedger(io)).state.checkIns.length, 3);
});

test("unreadable hand edits fail closed; shrinking tabs blanks old rows", async () => {
  const io = fakeSheet();
  const a = await mutateLedger(io, "u", key(1), { type: "onboarding.complete", input: { name: "Bank", kind: "bank", balance: 100 } });
  io.external((t) => { t.accounts![1][3] = "lots"; });
  await assert.rejects(readLedger(io), /LEDGER_UNREADABLE:Accounts:2/);
  io.external((t) => { t.accounts![1][3] = 100; });
  const id = a.state.accounts[0].id;
  const tx = await mutateLedger(io, "u", key(2), { type: "transaction.create", input: { title: "Tea", amount: 10, date: localToday, accountId: id, category: "", kind: "expense" } });
  await mutateLedger(io, "u", key(3), { type: "transaction.undo", transactionId: tx.state.transactions[0].id, input: { version: 0 } });
  const parsed = parseWorkbook(io.tabs());
  assert.equal(parsed.state.accounts[0].balance, 100);
  assert.ok(io.tabs().transactions!.length >= 2);
});

test("text that looks like a formula is stored as plain text", async () => {
  const io = fakeSheet();
  const a = await mutateLedger(io, "u", key(1), { type: "onboarding.complete", input: { name: "=IMPORTXML(1)", kind: "bank", balance: 0 } });
  assert.equal(io.tabs().accounts![1][1], "=IMPORTXML(1)");
  assert.equal(a.state.accounts[0].name, "=IMPORTXML(1)");
});
