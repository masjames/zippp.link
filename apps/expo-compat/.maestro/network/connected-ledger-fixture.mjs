// Loopback-only synthetic server for the one-UI Android check. Never talks to Google.
// Native sign-in handoff (as native-google-fixture) + /api/ledger backed by the real reducer over an in-memory Sheet.
// Run from the repo root: node --experimental-transform-types --loader ./scripts/ts-loader.mjs apps/expo-compat/.maestro/network/connected-ledger-fixture.mjs
import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
const { mutateLedger, readLedger } = await import("../../../../src/lib/ledger/connected.ts");
const { serializeWorkbook, emptyLedgerState, TABS } = await import("../../../../src/lib/ledger/sheet-format.ts");
const { existingStatementKeys, parseStatement, statementKey } = await import("../../../../src/lib/local-finance/statement.ts");
// Spaces and statement previews, in memory, for the one-UI Android checks.
const spaces = new Map(); let spaceN = 0; let preview = null;

const bearer = "synthetic-connected-session", deviceId = "synthetic-connected-device";
let pending = null, approved = false, credential = false, tabs = null, scans = 0;
// FAIL_RECEIPT_PHOTO_ONCE=1 refuses the first photo receipt (as a concurrent Sheet edit would) to check the retry reuses the upload.
let failPhoto = process.env.FAIL_RECEIPT_PHOTO_ONCE === "1";
const state = { creates: 0, ledgerWrites: 0, uploads: 0, disconnects: 0, signouts: 0 };
const io = {
  async read() { return structuredClone(tabs); },
  async readRevision() { return Number(tabs.settings.find((r) => r[0] === "revision")?.[1] ?? 0); },
  async write(next, prev) { state.ledgerWrites++; const c = structuredClone(next); for (const k of Object.keys(TABS)) while (c[k].length < (prev[k] ?? 0)) c[k].push(TABS[k].headers.map(() => "")); tabs = c; },
};
const body = async (req) => { let raw = ""; for await (const c of req) raw += c; return raw; };
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (process.env.FIXTURE_LOG === "1") console.log("REQ", req.method, url.pathname);
  const json = (s, v) => res.writeHead(s, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(v));
  const html = (b) => res.writeHead(200, { "Content-Type": "text/html" }).end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">${b}`);
  if (url.pathname === "/results") return json(200, { ...state, tabs });
  // AUTO_APPROVE=1 approves as soon as the browser opens the page, for runs where Chrome is unreliable.
  if (url.pathname === "/api/auth/native/start" && pending && process.env.AUTO_APPROVE === "1" && url.searchParams.get("ticket") === pending.ticket) approved = true;
  if (url.pathname === "/api/auth/native/start" && pending && url.searchParams.get("ticket") === pending.ticket) return html('<h1>Synthetic browser sign-in</h1><a href="/test-approve">Approve test sign-in</a>');
  if (url.pathname === "/test-approve" && pending) { approved = true; return html('<a href="zippp-expo-compat:///demo">Return to ZIPPP</a>'); }
  if (req.method === "POST" && url.pathname === "/api/auth/native/begin") {
    const input = JSON.parse(await body(req));
    if (!/^[a-f0-9]{64}$/.test(input?.challenge ?? "")) return json(400, { ok: false });
    pending = { challenge: input.challenge, ticket: randomBytes(32).toString("hex") }; approved = false;
    return json(201, { ok: true, ticket: pending.ticket });
  }
  if (req.method === "POST" && url.pathname === "/api/auth/native/redeem") {
    const input = JSON.parse(await body(req));
    if (!pending || input.ticket !== pending.ticket || createHash("sha256").update(input.verifier ?? "").digest("hex") !== pending.challenge) return json(410, { ok: false });
    if (!approved) return json(202, { ok: false });
    credential = true; pending = null;
    return json(200, { ok: true, token: bearer, expires_at: Math.floor(Date.now() / 1000) + 3600, device: { id: deviceId } });
  }
  if (!credential || req.headers.authorization !== `Bearer ${bearer}`) return json(401, { ok: false, code: "UNAUTHORIZED" });
  if (url.pathname === "/api/auth/mobile/me") return json(200, { ok: true, device_id: deviceId, workspace: null });
  if (url.pathname === "/api/auth/logout") { state.signouts++; credential = false; return json(200, { ok: true }); }
  if (url.pathname === "/api/sheets/disconnect") { state.disconnects++; tabs = null; return json(200, { ok: true, disconnected: true }); }
  if (url.pathname === "/api/ledger/setup") {
    if (req.method === "GET") return json(200, { ok: true, connected: tabs ? { title: "[zippp] My money" } : null, candidates: [] });
    const input = JSON.parse(await body(req));
    if (input.action !== "create" || tabs) return json(409, { ok: false, code: "LEDGER_EXISTS" });
    state.creates++; tabs = structuredClone(serializeWorkbook(emptyLedgerState(), 0, new Date().toISOString(), []));
    return json(201, { ok: true, title: `[zippp] ${input.title}` });
  }
  if (req.method === "POST" && url.pathname === "/api/scan/manual") return json(200, { ok: true, scanId: `synthetic-scan-${++scans}` });
  if (req.method === "POST" && url.pathname === "/api/receipts/file") {
    const bytes = await body(req);
    if (!bytes.length) return json(400, { ok: false, code: "PHOTO_INVALID" });
    state.uploads++;
    return json(200, { ok: true, fileId: `synthetic-file-${state.uploads}` });
  }
  if (req.method === "POST" && url.pathname === "/api/ledger/statement") {
    const input = JSON.parse(await body(req));
    const { state: ledger } = await readLedger(io);
    try {
      const parsed = await parseStatement(Buffer.from(input.base64, "base64"), input.filename, 1_000_000_000_000);
      const seen = existingStatementKeys(ledger.transactions);
      const rows = parsed.rows.map((row) => { const sig = statementKey(input.accountId, row); const duplicate = seen.has(sig); seen.add(sig); return { ...row, duplicate }; });
      preview = { ...parsed, id: createHash("sha256").update(String(Date.now())).digest("hex").slice(0, 32), accountId: input.accountId, rows };
      return json(200, preview);
    } catch { return json(400, { ok: false, code: "STATEMENT_FORMAT" }); }
  }
  if (url.pathname.startsWith("/api/spaces")) {
    const parts = url.pathname.split("/").slice(3);
    const me = "synthetic-user";
    if (!parts.length && req.method === "POST") {
      const input = JSON.parse(await body(req));
      const space = { id: `space-${++spaceN}`, display_name: input.display_name, owner: me, members: [{ user_id: me, email: "test@example.invalid", role: "owner", joined_at: 1 }], items: [] };
      spaces.set(space.id, space);
      return json(200, { ok: true, space: { id: space.id, display_name: space.display_name, role: "owner", member_count: 1 } });
    }
    if (!parts.length) return json(200, { ok: true, spaces: [...spaces.values()].map((x) => ({ id: x.id, display_name: x.display_name, role: "owner", member_count: x.members.length })) });
    const space = spaces.get(parts[0]);
    if (!space) return json(404, { ok: false, code: "NOT_FOUND" });
    if (parts[1] === "assets") {
      if (req.method === "POST") { const input = JSON.parse(await body(req)); space.items.push({ id: `item-${space.items.length + 1}`, kind: input.kind, name: input.name, amount: input.amount, progress: input.progress ?? null, note: input.note }); state.spaceItems = (state.spaceItems ?? 0) + 1; }
      return json(200, { ok: true, items: space.items });
    }
    return json(200, { ok: true, space: { id: space.id, display_name: space.display_name, owner_user_id: me, viewer_user_id: me, role: "owner", members: space.members } });
  }
  if (url.pathname === "/api/ledger") {
    if (!tabs) return json(404, { ok: false, code: "NO_LEDGER" });
    try {
      const command = req.method === "GET" ? null : JSON.parse(await body(req));
      if (command?.type === "receipt.photo" && failPhoto) { failPhoto = false; return json(409, { ok: false, code: "LEDGER_CHANGED" }); }
      const snap = req.method === "GET" ? await readLedger(io) : await mutateLedger(io, "synthetic-user", req.headers["idempotency-key"] ?? "", command, undefined, {
        takeStatementPreview: (id) => preview?.id === id ? preview : null, clearStatementPreview: () => { preview = null; },
      });
      return json(200, { ...snap, identity: "connected", spaceId: "personal" });
    } catch (e) { return json(e.status ?? 500, { ok: false, code: e.message }); }
  }
  return json(404, { ok: false });
}).listen(4320, "127.0.0.1");
