import { mutateLedger, readLedger } from "@/lib/ledger/connected";
import { fail, ledgerContext, ledgerFailure, reply } from "@/lib/ledger/route-context";
import { clearStatementPreview, loadStatementPreview } from "@/lib/ledger/statement-preview";

export const runtime = "nodejs";
const MAX_BODY = 8192;

export async function GET(req: Request) {
  const ctx = await ledgerContext(req);
  if ("error" in ctx) return ctx.error;
  try {
    const snapshot = await readLedger(ctx.io);
    return reply({ ...snapshot, identity: "connected", spaceId: "personal", ledgerTitle: ctx.connection.title });
  } catch (error) { return ledgerFailure(error); }
}

export async function POST(req: Request) {
  const ctx = await ledgerContext(req);
  if ("error" in ctx) return ctx.error;
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("JSON_REQUIRED", 415);
  // Refuse an oversized body from its declared length before reading it.
  if (Number(req.headers.get("content-length") ?? "0") > MAX_BODY) return fail("BODY_TOO_LARGE", 413);
  const raw = await req.text();
  if (Buffer.byteLength(raw) > MAX_BODY) return fail("BODY_TOO_LARGE", 413);
  let command: unknown;
  try { command = JSON.parse(raw); } catch { return fail("INVALID_REQUEST", 400); }
  const parsed = command && typeof command === "object" && !Array.isArray(command)
    ? command as { type?: unknown; input?: unknown }
    : null;
  if (parsed?.type === "cash.adjust") return fail("UNKNOWN_COMMAND", 400);
  if (parsed?.type === "account.rename") return fail("UNKNOWN_COMMAND", 400);
  if (parsed?.type === "transaction.edit" && parsed.input && typeof parsed.input === "object" &&
      !Array.isArray(parsed.input) && Object.hasOwn(parsed.input, "date")) {
    return fail("TRANSACTION_DATE_UNSUPPORTED", 409);
  }
  const { userId } = ctx.user;
  const { spreadsheetId } = ctx.connection;
  try {
    // A statement import applies the rows the person reviewed in POST /api/ledger/statement.
    const importing = (command as { type?: unknown } | null)?.type === "statement.import";
    const preview = importing ? await loadStatementPreview(userId, spreadsheetId) : null;
    let used = false;
    const snapshot = await mutateLedger(ctx.io, userId, req.headers.get("idempotency-key") ?? "", command, undefined, importing ? {
      takeStatementPreview: (previewId) => preview?.id === previewId ? preview : null,
      clearStatementPreview: () => { used = true; },
    } : {});
    if (used) await clearStatementPreview(userId, spreadsheetId);
    return reply({ ...snapshot, identity: "connected", spaceId: "personal", ledgerTitle: ctx.connection.title });
  } catch (error) { return ledgerFailure(error); }
}
