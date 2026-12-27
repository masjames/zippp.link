import { NextResponse } from "next/server";
import { nativeOAuthDirectory } from "@/lib/auth/native-oauth";
import { resolveBearerUser } from "@/lib/auth/mobile-auth";
import { claimLocalSheetCreate } from "@/lib/google/local-sheet-create";
import { findZippSpreadsheets, getHeaderRow, getSpreadsheetMeta, SheetsAuthError } from "@/lib/google/sheets";
import { PERSONAL_EXPENSE_HEADERS, buildDefaultMap } from "@/lib/google/templates";
import { loadWorkspaceForUser, saveWorkspace } from "@/lib/google/workspace-store";

export const runtime = "nodejs";
const sheetId = /^[A-Za-z0-9_-]{1,150}$/;
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (code: string, status: number) => reply({ ok: false, code }, status);

async function handle(req: Request, attach: boolean) {
  const directory = nativeOAuthDirectory(req);
  if (!directory || process.env.ZIPPP_LOCAL_SHEET_REOPEN_ONLY !== "1") return fail("NOT_FOUND", 404);
  try {
    const auth = await resolveBearerUser(req);
    if (!auth.user) return fail(auth.error ?? "UNAUTHORIZED", auth.error === "SERVER_MISCONFIGURED" ? 503 : 401);
    const owner = auth.user.userId;
    if (!attach) {
      if (await loadWorkspaceForUser(owner)) return fail("WORKSPACE_EXISTS", 409);
      const candidates = await findZippSpreadsheets(owner, { ownedOnly: true });
      return reply({ ok: true, candidates: candidates.map(({ id, name }) => ({ id, name })) });
    }
    if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return fail("INVALID_REQUEST", 415);
    const input: unknown = await req.json().catch(() => null);
    if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length !== 1 || !("spreadsheetId" in input) ||
      typeof input.spreadsheetId !== "string" || !sheetId.test(input.spreadsheetId)) return fail("INVALID_REQUEST", 400);
    const requested = input.spreadsheetId;
    const current = await loadWorkspaceForUser(owner);
    if (current) return current.spreadsheet_id === requested
      ? reply({ ok: true, workspaceTitle: current.spreadsheet_title })
      : fail("WORKSPACE_EXISTS", 409);

    // Never read arbitrary IDs from the app. Confirm the file is still in this user's owned Drive list.
    const candidates = await findZippSpreadsheets(owner, { ownedOnly: true });
    if (!candidates.some(candidate => candidate.id === requested)) return fail("SHEET_NOT_FOUND", 404);
    const meta = await getSpreadsheetMeta(requested, owner);
    const tab = meta.sheetTabs[0];
    if (!tab || meta.spreadsheetId !== requested) return fail("SHEET_NOT_FOUND", 404);
    const headers = await getHeaderRow(requested, tab, owner);
    if (headers.length !== PERSONAL_EXPENSE_HEADERS.length || !headers.every((header, index) => header === PERSONAL_EXPENSE_HEADERS[index])) {
      return fail("SHEET_TEMPLATE_UNSUPPORTED", 422);
    }

    const claim = await claimLocalSheetCreate(directory, owner, "native-existing-workbook");
    if (claim.kind !== "claimed") return fail("SHEET_SETUP_UNAVAILABLE", 503);
    const latest = await loadWorkspaceForUser(owner);
    if (latest) {
      await claim.releaseBeforeCreate();
      return latest.spreadsheet_id === requested ? reply({ ok: true, workspaceTitle: latest.spreadsheet_title }) : fail("WORKSPACE_EXISTS", 409);
    }
    const { column_map, constants } = buildDefaultMap("personal-expense", headers);
    await saveWorkspace({
      google_user_id: owner, spreadsheet_id: requested, spreadsheet_title: meta.title, sheet_tab: tab,
      template_id: "personal-expense", column_map, constants, staff_names: [], outlets: [], default_outlet: null, headers,
    });
    await claim.complete(requested);
    return reply({ ok: true, workspaceTitle: meta.title });
  } catch (error) {
    if (error instanceof SheetsAuthError) return fail("GOOGLE_RECONSENT", 401);
    return fail("SHEET_SETUP_UNAVAILABLE", 503);
  }
}

export const GET = (req: Request) => handle(req, false);
export const POST = (req: Request) => handle(req, true);
