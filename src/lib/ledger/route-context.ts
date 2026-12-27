import { NextResponse } from "next/server";
import { resolveRequestUser } from "@/lib/auth/request-user";
import { SheetsAuthError } from "@/lib/google/sheets";
import { connectedLedgerEnabled, loadLedgerConnection } from "./connection-store";
import { LedgerError } from "./connected";
import { googleLedgerIO } from "./google-io";
import { LedgerFormatError } from "./sheet-format";

/** Shared by /api/ledger routes: no-store JSON replies, the signed-in user and their connected Sheet. */
export const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (code: string, status: number) => reply({ ok: false, code }, status);

export async function ledgerContext(req: Request) {
  if (!connectedLedgerEnabled()) return { error: fail("NOT_FOUND", 404) };
  const { user, error } = await resolveRequestUser(req);
  if (!user) return { error: fail(error === "SERVER_MISCONFIGURED" ? error : "UNAUTHORIZED", error === "SERVER_MISCONFIGURED" ? 503 : 401) };
  let connection;
  try { connection = await loadLedgerConnection(user.userId); } catch { return { error: fail("STORE_UNAVAILABLE", 503) }; }
  if (!connection) return { error: fail("NO_LEDGER", 404) };
  return { user, io: googleLedgerIO(user.userId, connection.spreadsheetId), connection };
}

export function ledgerFailure(error: unknown) {
  if (error instanceof SheetsAuthError) return fail("GOOGLE_RECONSENT", 401);
  if (error instanceof LedgerFormatError) return reply({ ok: false, code: "LEDGER_UNREADABLE", tab: error.tab, row: error.row }, 422);
  if (error instanceof LedgerError) return fail(error.message, error.status);
  return fail("LEDGER_UNAVAILABLE", 503);
}
