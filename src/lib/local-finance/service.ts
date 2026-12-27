// Synthetic development fixtures only. Never used as a production ledger.
import { DatabaseSync } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { existingStatementKeys, parseStatement, statementKey, STATEMENT_BODY_LIMIT } from "./statement";
import { STATEMENT_MAX_ROWS, type StatementPreview } from "../../../apps/expo-compat/src/statement-types.ts";
import { createDemoState, type DemoState } from "../../../apps/expo-compat/src/demo-api.ts";
import { account, applyLedgerCommand, fail, fields, LedgerError, MAX_AMOUNT, object, string, type JsonObject } from "../ledger/commands.ts";

export const LOCAL_BODY_LIMIT = 8192;
export const STATEMENT_PATH = "/api/local-finance/statement";
export function localBodyLimit(path: string) { return path === STATEMENT_PATH ? STATEMENT_BODY_LIMIT : LOCAL_BODY_LIMIT; }
const STATEMENT_PREVIEW_TTL_MS = 15 * 60 * 1000;
const identities: Record<string, string> = { "test-a": "space-a", "test-b": "space-b" };
const LocalError = LedgerError;
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export function isLocalFinanceEnabled(env = process.env): boolean {
  return env.NODE_ENV === "development" && env.ZIPPP_LOCAL_FINANCE === "1" && !env.VERCEL && !env.CI;
}
function loopback(url: string) {
  try { const parsed = new URL(url); return parsed.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname); }
  catch { return false; }
}
function response(body: unknown, status = 200, origin?: string | null) {
  const headers: Record<string, string> = { "Cache-Control": "no-store", "Vary": "Origin" };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return Response.json(body, { status, headers });
}

export function createLocalFinanceService(filename: string) {
  // Defense in depth: even direct callers cannot open fixture storage in production.
  if (!isLocalFinanceEnabled()) throw new Error("LOCAL_FINANCE_DISABLED");
  mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS snapshots (
      owner TEXT NOT NULL, space TEXT NOT NULL, state TEXT NOT NULL,
      revision INTEGER NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(owner, space));
    CREATE TABLE IF NOT EXISTS operations (
      owner TEXT NOT NULL, space TEXT NOT NULL, key TEXT NOT NULL,
      fingerprint TEXT NOT NULL, entity TEXT, PRIMARY KEY(owner, space, key));
    CREATE TABLE IF NOT EXISTS statement_previews (
      owner TEXT NOT NULL, space TEXT NOT NULL, preview TEXT NOT NULL,
      expires INTEGER NOT NULL, PRIMARY KEY(owner, space));`);
  // Sessions are disposable. A server restart requires a new synthetic login, not data loss.
  const sessions = new Map<string, { owner: string; space: string; expires: number }>();
  const read = (owner: string, space: string): { state: DemoState; revision: number; updatedAt: string } => {
    const row = db.prepare("SELECT * FROM snapshots WHERE owner=? AND space=?").get(owner, space);
    if (!row) {
      const initial = createDemoState();
      initial.settings.onboardingComplete = false;
      db.prepare("INSERT OR IGNORE INTO snapshots VALUES (?, ?, ?, 0, ?)").run(owner, space, JSON.stringify(initial), new Date().toISOString());
      return read(owner, space);
    }
    return { state: JSON.parse(String(row.state)) as DemoState, revision: Number(row.revision), updatedAt: String(row.updated) };
  };
  const mutate = (owner: string, space: string, key: string, command: JsonObject) => {
    const fingerprint = hash(JSON.stringify(command));
    db.exec("BEGIN IMMEDIATE");
    try {
      const current = read(owner, space);
      const prior = db.prepare("SELECT fingerprint, entity FROM operations WHERE owner=? AND space=? AND key=?").get(owner, space, key);
      if (prior) {
        if (prior.fingerprint !== fingerprint) fail("IDEMPOTENCY_CONFLICT", 409);
        db.exec("COMMIT");
        return { ...current, entityId: prior.entity, replayed: true };
      }
      const state = current.state;
      const { next, entityId } = applyLedgerCommand(state, command, {
        mode: "local",
        takeStatementPreview: (previewId) => {
          const saved = db.prepare("SELECT preview, expires FROM statement_previews WHERE owner=? AND space=?").get(owner, space);
          if (!saved || Number(saved.expires) <= Date.now()) return null;
          const draft = JSON.parse(String(saved.preview)) as StatementPreview;
          return draft.id === previewId ? draft : null;
        },
        clearStatementPreview: () => { db.prepare("DELETE FROM statement_previews WHERE owner=? AND space=?").run(owner, space); },
      });
      const updatedAt = new Date().toISOString();
      const revision = current.revision + (next === state ? 0 : 1);
      db.prepare("UPDATE snapshots SET state=?, revision=?, updated=? WHERE owner=? AND space=?")
        .run(JSON.stringify(next), revision, updatedAt, owner, space);
      db.prepare("INSERT INTO operations VALUES (?, ?, ?, ?, ?)").run(owner, space, key, fingerprint, entityId);
      db.exec("COMMIT");
      return { state: next, revision, updatedAt, entityId, replayed: next === state };
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  };
  return {
    close: () => db.close(),
    async handle(request: Request): Promise<Response> {
      if (!isLocalFinanceEnabled() || !loopback(request.url)) return response({ code: "NOT_FOUND" }, 404);
      const origin = request.headers.get("origin");
      if (origin && !loopback(origin)) return response({ code: "ORIGIN_DENIED" }, 403);
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": origin ?? "http://127.0.0.1:8081", "Vary": "Origin",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, Idempotency-Key, X-Space-Id",
      } });
      try {
        const path = new URL(request.url).pathname;
        if (path !== "/api/local-finance" && path !== "/api/local-finance/session" && path !== STATEMENT_PATH) return response({ code: "NOT_FOUND" }, 404, origin);
        if (path !== "/api/local-finance" && request.method !== "POST") return response({ code: "METHOD_NOT_ALLOWED" }, 405, origin);
        let body: JsonObject = {};
        if (request.method === "POST") {
          if (!request.headers.get("content-type")?.startsWith("application/json")) fail("JSON_REQUIRED", 415);
          const raw = await request.text();
          if (Buffer.byteLength(raw) > localBodyLimit(path)) fail("BODY_TOO_LARGE", 413);
          try { body = object(JSON.parse(raw)); } catch { fail(); }
        }
        if (path.endsWith("/session") && request.method === "POST") {
          fields(body, ["identity"]);
          const owner = string(body.identity);
          if (!Object.hasOwn(identities, owner)) fail("UNKNOWN_TEST_IDENTITY", 401);
          const token = randomUUID();
          sessions.set(hash(token), { owner, space: identities[owner], expires: Date.now() + 3600_000 });
          return response({ token, identity: owner, spaceId: identities[owner] }, 200, origin);
        }
        const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
        const session = bearer && sessions.get(hash(bearer));
        if (!session || session.expires < Date.now()) fail("UNAUTHORIZED", 401);
        if (request.headers.get("x-space-id") !== session.space) fail("SPACE_FORBIDDEN", 403);
        db.prepare("DELETE FROM statement_previews WHERE expires <= ?").run(Date.now());
        if (path === STATEMENT_PATH) {
          fields(body, ["filename", "base64", "accountId"]);
          const filename = string(body.filename);
          if (!/\.(csv|xlsx)$/i.test(filename) || typeof body.base64 !== "string" || !/^[a-zA-Z0-9+/]+={0,2}$/.test(body.base64)) fail("STATEMENT_FORMAT");
          const accountId = account(read(session.owner, session.space).state, body.accountId);
          let parsed;
          try {
            parsed = await parseStatement(Buffer.from(body.base64, "base64"), filename, MAX_AMOUNT);
          } catch {
            return response({ code: "STATEMENT_FORMAT" }, 400, origin);
          }
          const seen = existingStatementKeys(read(session.owner, session.space).state.transactions);
          const rows = parsed.rows.map((row) => {
            const signature = statementKey(accountId, row);
            const duplicate = seen.has(signature);
            seen.add(signature);
            return { ...row, duplicate };
          });
          const preview: StatementPreview = { ...parsed, id: randomUUID(), accountId, rows };
          db.prepare("INSERT OR REPLACE INTO statement_previews VALUES (?, ?, ?, ?)")
            .run(session.owner, session.space, JSON.stringify(preview), Date.now() + STATEMENT_PREVIEW_TTL_MS);
          return response(preview, 200, origin);
        }
        if (request.method === "GET") return response({ ...read(session.owner, session.space), identity: session.owner, spaceId: session.space }, 200, origin);
        if (request.method !== "POST") return response({ code: "METHOD_NOT_ALLOWED" }, 405, origin);
        const key = string(request.headers.get("idempotency-key"));
        if (!/^[a-zA-Z0-9_-]{8,100}$/.test(key)) fail("INVALID_IDEMPOTENCY_KEY");
        return response({ ...mutate(session.owner, session.space, key, body), identity: session.owner, spaceId: session.space }, 200, origin);
      } catch (error) {
        return response({ code: error instanceof LocalError ? error.message : "LOCAL_SERVICE_ERROR" }, error instanceof LocalError ? error.status : 500, origin);
      }
    },
  };
}
