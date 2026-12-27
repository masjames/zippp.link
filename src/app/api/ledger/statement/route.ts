import { randomUUID } from "node:crypto";
import { readLedger } from "@/lib/ledger/connected";
import { account, fields, LedgerError, MAX_AMOUNT, object, string } from "@/lib/ledger/commands";
import { fail, ledgerContext, ledgerFailure, reply } from "@/lib/ledger/route-context";
import { saveStatementPreview } from "@/lib/ledger/statement-preview";
import { existingStatementKeys, parseStatement, statementKey, STATEMENT_BODY_LIMIT } from "@/lib/local-finance/statement";
import type { StatementPreview } from "../../../../../apps/expo-compat/src/statement-types";

export const runtime = "nodejs";

/**
 * Read a CSV or XLSX bank statement for review. Nothing is written to the Sheet here: the person picks
 * rows, then sends { type: "statement.import", input: { previewId, selected } } to POST /api/ledger.
 * Rows already in the Sheet for this account are marked duplicate and cannot be imported.
 */
export async function POST(req: Request) {
  const ctx = await ledgerContext(req);
  if ("error" in ctx) return ctx.error;
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("JSON_REQUIRED", 415);
  // Refuse an oversized body from its declared length before reading it.
  if (Number(req.headers.get("content-length") ?? "0") > STATEMENT_BODY_LIMIT) return fail("BODY_TOO_LARGE", 413);
  const raw = await req.text();
  if (Buffer.byteLength(raw) > STATEMENT_BODY_LIMIT) return fail("BODY_TOO_LARGE", 413);
  try {
    let body;
    try { body = object(JSON.parse(raw)); } catch { return fail("INVALID_REQUEST", 400); }
    fields(body, ["filename", "base64", "accountId"]);
    const filename = string(body.filename);
    if (!/\.(csv|xlsx)$/i.test(filename) || typeof body.base64 !== "string" || !/^[a-zA-Z0-9+/]+={0,2}$/.test(body.base64)) return fail("STATEMENT_FORMAT", 400);
    const { state } = await readLedger(ctx.io);
    const accountId = account(state, body.accountId);
    let parsed;
    try { parsed = await parseStatement(Buffer.from(body.base64, "base64"), filename, MAX_AMOUNT); }
    catch { return fail("STATEMENT_FORMAT", 400); }
    const seen = existingStatementKeys(state.transactions);
    const rows = parsed.rows.map((row) => {
      const signature = statementKey(accountId, row);
      const duplicate = seen.has(signature);
      seen.add(signature);
      return { ...row, duplicate };
    });
    const preview: StatementPreview = { ...parsed, id: randomUUID(), accountId, rows };
    await saveStatementPreview(ctx.user.userId, ctx.connection.spreadsheetId, preview);
    return reply(preview);
  } catch (error) {
    if (error instanceof LedgerError) return fail(error.message, error.status);
    return ledgerFailure(error);
  }
}
