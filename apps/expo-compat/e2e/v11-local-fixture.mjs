// Development QA only. All records are synthetic and all HTTP is loopback.
// Run with the root TypeScript loader. Pass --serve to keep a seeded fixture
// on :4318 for Expo on Android; otherwise verify SQLite and session restart.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { startLocalFinanceServer } from "../../../scripts/local-finance-server.mjs";

const expected = { spendable: 2_840_000, savings: 350_000, included: 800_000 };
export const v11Totals = { ...expected, remaining: expected.spendable - expected.included };

const dayKey = (day) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;

export async function openV11Fixture({ port = 0, now = new Date() } = {}) {
  process.env.NODE_ENV = "development";
  process.env.ZIPPP_LOCAL_FINANCE = "1";
  const dir = await mkdtemp(join(tmpdir(), "zippp-v11-fixture-"));
  const filename = join(dir, "synthetic.sqlite");
  const cutoff = dayKey(new Date(now.getFullYear(), now.getMonth() + 1, 1));
  let service;
  let destroyed = false;
  let sequence = 0;

  async function start() {
    assert(!service && !destroyed);
    service = await startLocalFinanceServer({ filename, port });
  }
  async function stop() {
    if (!service) return;
    const running = service;
    service = undefined;
    await running.close();
  }
  async function close() {
    if (destroyed) return;
    destroyed = true;
    try { await stop(); } finally { await rm(dir, { recursive: true, force: true }); }
  }
  async function request(path = "", { headers = {}, body, status = 200 } = {}) {
    assert(service);
    const response = await fetch(service.url + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { ...headers, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();
    assert.equal(response.status, status, `Unexpected fixture response for ${path || "/"}: ${data.code ?? ""}`);
    return data;
  }
  async function authenticate() {
    const { token, spaceId } = await request("/session", { body: { identity: "test-a" } });
    assert.equal(spaceId, "space-a");
    return { Authorization: `Bearer ${token}`, "X-Space-Id": spaceId };
  }
  const read = (headers, status) => request("", { headers, status });
  const command = (headers, type, input = {}, billId) => request("", {
    headers: { ...headers, "Idempotency-Key": `v11-seed-${++sequence}` },
    body: { type, input, ...(billId ? { billId } : {}) },
  });
  function check({ state }) {
    assert.equal(state.settings.onboardingComplete, true);
    assert.equal(state.settings.cycleDay, 1);
    assert.equal(state.accounts.filter(a => a.kind !== "savings").reduce((sum, a) => sum + a.balance, 0), expected.spendable);
    assert.equal(state.accounts.filter(a => a.kind === "savings").reduce((sum, a) => sum + a.balance, 0), expected.savings);
    const included = state.bills.filter(b => !b.paid && b.date < cutoff);
    assert.equal(included.reduce((sum, b) => sum + b.amount, 0), expected.included);
    assert.deepEqual(included.map(b => b.title).sort(), ["V11 included rent", "V11 included utilities"]);
    assert.equal(state.bills.filter(b => b.paid).length, 2);
    assert.equal(state.bills.filter(b => !b.paid && b.date >= cutoff).length, 1);
  }
  async function seed() {
    const headers = await authenticate();
    const { state } = await read(headers);
    assert.equal(state.settings.onboardingComplete, false, "Seed requires a fresh workspace");
    for (const { id, version } of state.bills) await command(headers, "bill.pay", { accountId: "daily", version: version ?? 0 }, id);
    await command(headers, "account.transfer", { fromId: "savings", toId: "daily", amount: 500_000 });
    await command(headers, "transaction.create", { title: "V1.1 fixture calibration", kind: "expense", category: "Other", amount: 430_000, accountId: "daily", date: dayKey(now) });
    for (const [title, amount, date] of [
      ["V11 included rent", 500_000, dayKey(now)],
      ["V11 included utilities", 300_000, dayKey(now)],
      ["V11 future bill", 125_000, dayKey(new Date(now.getFullYear(), now.getMonth() + 1, 2))],
    ]) await command(headers, "bill.create", { title, amount, date, recurring: false, reminder: false });
    await command(headers, "onboarding.complete");
    check(await read(headers));
  }
  try {
    await start();
    await seed();
    return {
      get url() { return service?.url; },
      close,
      async verifyRestart() {
        const previous = await authenticate();
        const { revision } = await read(previous);
        await stop();
        await start();
        await read(previous, 401);
        const restored = await read(await authenticate());
        assert.equal(restored.revision, revision);
        check(restored);
      },
    };
  } catch (error) {
    await close();
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const serve = process.argv[2] === "--serve";
  const fixture = await openV11Fixture({ port: serve ? 4318 : 0 });
  try {
    if (serve) {
      console.log(`Synthetic v1.1 fixture ready at ${fixture.url}`);
      await new Promise(resolve => { process.once("SIGINT", resolve); process.once("SIGTERM", resolve); });
    } else {
      await fixture.verifyRestart();
      console.log("v1.1 synthetic totals, SQLite persistence, and session invalidation verified over HTTP.");
    }
  } finally { await fixture.close(); }
}
