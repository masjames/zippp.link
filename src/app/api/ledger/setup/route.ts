import { NextResponse } from "next/server";
import { resolveRequestUser } from "@/lib/auth/request-user";
import { claimSheetCreate } from "@/lib/google/create-claim";
import { findZippSpreadsheets, SheetsAuthError } from "@/lib/google/sheets";
import { connectedLedgerEnabled, loadLedgerConnection, saveLedgerConnection } from "@/lib/ledger/connection-store";
import { readLedger } from "@/lib/ledger/connected";
import { createLedgerWorkbook, googleLedgerIO } from "@/lib/ledger/google-io";
import { emptyLedgerState, LedgerFormatError, serializeWorkbook } from "@/lib/ledger/sheet-format";

export const runtime = "nodejs";
const ID = /^[A-Za-z0-9_-]{1,150}$/;
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (code: string, status: number) => reply({ ok: false, code }, status);

async function auth(req: Request) {
  if (!connectedLedgerEnabled()) return { error: fail("NOT_FOUND", 404) };
  const { user, error } = await resolveRequestUser(req);
  if (!user) return { error: fail(error === "SERVER_MISCONFIGURED" ? error : "UNAUTHORIZED", error === "SERVER_MISCONFIGURED" ? 503 : 401) };
  return { user };
}

/** Owned ZIPPP workbooks that read as a ledger. Others are not offered. */
async function ledgerCandidates(userId: string) {
  const hits = await findZippSpreadsheets(userId, { ownedOnly: true });
  const out: { id: string; name: string }[] = [];
  for (const hit of hits.slice(0, 10)) {
    try { await readLedger(googleLedgerIO(userId, hit.id)); out.push({ id: hit.id, name: hit.name }); }
    catch (e) { if (e instanceof SheetsAuthError) throw e; }
  }
  return out;
}

export async function GET(req: Request) {
  const a = await auth(req);
  if ("error" in a) return a.error;
  try {
    const connection = await loadLedgerConnection(a.user.userId);
    if (connection) return reply({ ok: true, connected: { title: connection.title }, candidates: [] });
    return reply({ ok: true, connected: null, candidates: await ledgerCandidates(a.user.userId) });
  } catch (e) {
    if (e instanceof SheetsAuthError) return fail("GOOGLE_RECONSENT", 401);
    return fail("SETUP_UNAVAILABLE", 503);
  }
}

/**
 * { action: "create", title } creates one ledger workbook in the user's Drive, only on this explicit request.
 * { action: "attach", spreadsheetId } links an owned workbook that reads as a ledger. Never replaces a connection.
 */
export async function POST(req: Request) {
  const a = await auth(req);
  if ("error" in a) return a.error;
  const owner = a.user.userId;
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("JSON_REQUIRED", 415);
  const input: unknown = await req.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("INVALID_REQUEST", 400);
  const body = input as Record<string, unknown>;
  try {
    const current = await loadLedgerConnection(owner);
    if (body.action === "attach") {
      if (Object.keys(body).length !== 2 || typeof body.spreadsheetId !== "string" || !ID.test(body.spreadsheetId)) return fail("INVALID_REQUEST", 400);
      if (current) return current.spreadsheetId === body.spreadsheetId ? reply({ ok: true, title: current.title }) : fail("LEDGER_EXISTS", 409);
      const hit = (await findZippSpreadsheets(owner, { ownedOnly: true })).find((h) => h.id === body.spreadsheetId);
      if (!hit) return fail("SHEET_NOT_FOUND", 404);
      await readLedger(googleLedgerIO(owner, hit.id));
      await saveLedgerConnection({ userId: owner, spreadsheetId: hit.id, title: hit.name });
      return reply({ ok: true, title: hit.name });
    }
    if (body.action === "create") {
      if (Object.keys(body).length !== 2 || typeof body.title !== "string") return fail("INVALID_REQUEST", 400);
      const name = body.title.trim();
      if (!name || name.length > 80) return fail("SHEET_NAME_INVALID", 400);
      if (current) return fail("LEDGER_EXISTS", 409);
      const title = `[zippp] ${name}`;
      // Already in their Drive (for example, an earlier create whose reply was lost): attach it, never make a second.
      const existing = (await findZippSpreadsheets(owner, { ownedOnly: true })).find((hit) => hit.name === title);
      if (existing) {
        try { await readLedger(googleLedgerIO(owner, existing.id)); }
        catch (e) { if (e instanceof SheetsAuthError) throw e; return fail("SHEET_NAME_IN_USE", 409); }
        await saveLedgerConnection({ userId: owner, spreadsheetId: existing.id, title: existing.name });
        return reply({ ok: true, title: existing.name });
      }
      const claim = await claimSheetCreate(owner, `ledger:${title}`);
      if (!claim) return fail("SHEET_CREATE_UNAVAILABLE", 503);
      if (claim.kind === "pending") return fail("SHEET_CREATE_UNCONFIRMED", 409);
      if (claim.kind === "completed") {
        const done = await loadLedgerConnection(owner);
        return done?.spreadsheetId === claim.spreadsheetId ? reply({ ok: true, title: done.title }) : fail("SHEET_CREATE_UNCONFIRMED", 409);
      }
      let created;
      try {
        created = await createLedgerWorkbook(owner, title, serializeWorkbook(emptyLedgerState(), 0, new Date().toISOString(), []));
      } catch (e) {
        // The provider may have created it anyway; leave the claim pending so nothing creates twice.
        return e instanceof SheetsAuthError ? fail("GOOGLE_RECONSENT", 401) : fail("SHEET_CREATE_UNCONFIRMED", 503);
      }
      await saveLedgerConnection({ userId: owner, spreadsheetId: created.spreadsheetId, title: created.title });
      await claim.complete(created.spreadsheetId);
      return reply({ ok: true, title: created.title }, 201);
    }
    return fail("INVALID_REQUEST", 400);
  } catch (e) {
    if (e instanceof SheetsAuthError) return fail("GOOGLE_RECONSENT", 401);
    if (e instanceof LedgerFormatError) return fail("SHEET_TEMPLATE_UNSUPPORTED", 422);
    return fail("SETUP_UNAVAILABLE", 503);
  }
}
