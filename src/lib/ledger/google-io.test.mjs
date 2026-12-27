import assert from "node:assert/strict";
import { mock, test } from "node:test";

// One in-memory workbook behind a Google stand-in. Drive `version` moves on every change, like Google's.
let book, calls, driveDenied;
mock.module("@/lib/google/sheets", { namedExports: {
  async googleUserFetch(url, init = {}) {
    const u = new URL(url);
    calls.push(`${init.method ?? "GET"} ${u.hostname === "www.googleapis.com" ? "drive.version" : u.pathname.split(":").pop()}`);
    if (u.hostname === "www.googleapis.com") { if (driveDenied) throw new Error("403"); return { version: String(book.version) }; }
    if (u.pathname.endsWith(":batchGet")) return { valueRanges: u.searchParams.getAll("ranges").map((r) => ({ values: book.tabs[r.replace(/^'|'$/g, "")] ?? [] })) };
    if (u.pathname.endsWith(":batchUpdate")) {
      const body = JSON.parse(init.body);
      book.written = body.data.map((d) => d.range.split("!")[0].replace(/^'|'$/g, ""));
      for (const d of body.data) book.tabs[d.range.split("!")[0].replace(/^'|'$/g, "")] = d.values;
      book.version++;
      return {};
    }
    return { values: (book.tabs.Settings ?? []).slice(0, 3) };
  },
} });
delete process.env.UPSTASH_REDIS_REST_URL;
const { googleLedgerIO } = await import("./google-io.ts");
const { mutateLedger, readLedger } = await import("./connected.ts");
const { serializeWorkbook, emptyLedgerState, TABS } = await import("./sheet-format.ts");

function fresh() {
  const wb = serializeWorkbook(emptyLedgerState(), 0, "", []);
  book = { version: 7, tabs: Object.fromEntries(Object.entries(wb).map(([k, v]) => [TABS[k].name, v])) };
  calls = []; driveDenied = false;
}
const setup = { type: "onboarding.complete", input: { name: "BCA", kind: "bank", balance: 1000 } };

test("unchanged Sheet loads from the copy read at its Drive version; any edit refetches", async () => {
  fresh();
  await readLedger(googleLedgerIO("u-io-1", "s1"));
  assert.deepEqual(calls, ["GET drive.version", "GET batchGet"]);
  calls = [];
  await readLedger(googleLedgerIO("u-io-1", "s1"));
  assert.deepEqual(calls, ["GET drive.version"], "no full read when nothing changed");
  book.version++; // the person edited a cell in Sheets
  calls = [];
  await readLedger(googleLedgerIO("u-io-1", "s1"));
  assert.deepEqual(calls, ["GET drive.version", "GET batchGet"]);
});

test("an edit in Sheets between ZIPPP's read and write is refused, not overwritten", async () => {
  fresh();
  const io = googleLedgerIO("u-io-2", "s2");
  const realRead = io.read.bind(io);
  io.read = async () => { const values = await realRead(); book.version++; return values; }; // edit lands mid-command
  await assert.rejects(mutateLedger(io, "u-io-2", "idem-key-0001", setup), /LEDGER_CHANGED/);
  assert.ok(!calls.some((c) => c.startsWith("POST")), "nothing written");
});

test("a write sends only the tabs whose rows changed", async () => {
  fresh();
  await mutateLedger(googleLedgerIO("u-io-3", "s3"), "u-io-3", "idem-key-0002", setup);
  assert.deepEqual(book.written.sort(), ["Accounts", "Settings", "_zippp_ops"].sort());
  const accountId = (await readLedger(googleLedgerIO("u-io-3", "s3"))).state.accounts[0].id;
  await mutateLedger(googleLedgerIO("u-io-3", "s3"), "u-io-3", "idem-key-0003",
    { type: "transaction.create", input: { title: "Lunch", category: "Food", amount: 100, kind: "expense", accountId, date: "2026-11-24" } });
  assert.ok(book.written.includes("Transactions") && !book.written.includes("Bills") && !book.written.includes("Receipts"));
});

test("without Drive access to the file it reads the whole Sheet and checks the revision cell, as before", async () => {
  fresh(); driveDenied = true;
  await mutateLedger(googleLedgerIO("u-io-4", "s4"), "u-io-4", "idem-key-0004", setup);
  const label = (c) => c.includes("/values/") ? "GET revision cell" : c;
  assert.deepEqual(calls.filter((c) => !c.includes("drive")).map(label), ["GET batchGet", "GET revision cell", "POST batchUpdate"]);
});
