import { NextResponse } from "next/server";
import { resolveBearerUser } from "@/lib/auth/mobile-auth";
import { mobileApiEnabled } from "@/lib/mobile/config";
import { claimLocalSheetCreate, localSheetCreateDirectory } from "@/lib/google/local-sheet-create";
import { createTemplateSpreadsheet, findZippSpreadsheets, SheetsAuthError } from "@/lib/google/sheets";
import { buildDefaultMap, buildZippSheetTitle } from "@/lib/google/templates";
import { loadWorkspaceForUser, saveWorkspace } from "@/lib/google/workspace-store";

export const runtime = "nodejs";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
function failure(code: string, status: number) { return reply({ ok: false, code }, status); }

// First-workbook setup only. No cookie fallback or shared-Space targeting.
export async function POST(req: Request) {
  const directory = localSheetCreateDirectory(req);
  if (!directory || !mobileApiEnabled() || process.env.ZIPPP_LOCAL_NATIVE_SHEET !== "1") return failure("NOT_FOUND", 404);
  if (process.env.ZIPPP_LOCAL_SHEET_REOPEN_ONLY === "1") return failure("SHEET_CREATE_DISABLED", 403);
  try {
    const auth = await resolveBearerUser(req);
    if (!auth.user) {
      return failure(auth.error ?? "UNAUTHORIZED", auth.error === "SERVER_MISCONFIGURED" ? 503 : 401);
    }
    const subject = auth.user.userId;
    const input: unknown = await req.json().catch(() => null);
    if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length !== 1 || !("sheetName" in input) ||
        typeof input.sheetName !== "string" || input.sheetName.length > 80) return failure("INVALID_REQUEST", 400);
    const title = buildZippSheetTitle(input.sheetName);
    if (!title) return failure("INVALID_REQUEST", 400);

    // Reserve the first-workbook slot per authenticated owner, even if a retry changes the title.
    const claim = await claimLocalSheetCreate(directory, subject, "native-first-workbook");
    if (claim.kind === "pending") return failure("SHEET_CREATE_UNCONFIRMED", 503);
    if (claim.kind === "completed") {
      const current = await loadWorkspaceForUser(subject);
      if (current?.spreadsheet_id === claim.spreadsheetId && current.spreadsheet_title === title && current.template_id === "personal-expense") {
        return reply({ ok: true, workspaceTitle: current.spreadsheet_title });
      }
      return failure("WORKSPACE_EXISTS", 409);
    }

    let blocked: string | null;
    try {
      if (await loadWorkspaceForUser(subject)) blocked = "WORKSPACE_EXISTS";
      else blocked = (await findZippSpreadsheets(subject)).some(hit => hit.name.trim().toLowerCase() === title.toLowerCase()) ? "SHEET_NAME_IN_USE" : null;
    } catch (error) {
      await claim.releaseBeforeCreate();
      throw error;
    }
    if (blocked) {
      await claim.releaseBeforeCreate();
      return failure(blocked, 409);
    }

    const templateId = "personal-expense";
    try {
      const { meta, sheetTab, headers } = await createTemplateSpreadsheet(templateId, title, subject);
      const { column_map, constants } = buildDefaultMap(templateId, headers);
      await saveWorkspace({
        google_user_id: subject,
        spreadsheet_id: meta.spreadsheetId,
        spreadsheet_title: meta.title,
        sheet_tab: sheetTab,
        template_id: templateId,
        column_map,
        constants,
        staff_names: [],
        outlets: [],
        default_outlet: null,
        headers,
      });
      await claim.complete(meta.spreadsheetId);
      return reply({ ok: true, workspaceTitle: meta.title }, 201);
    } catch {
      // Nothing after a possible provider create permits another submission.
      return failure("SHEET_CREATE_UNCONFIRMED", 503);
    }
  } catch (error) {
    if (error instanceof SheetsAuthError) return failure("GOOGLE_RECONSENT", 401);
    return failure("SHEET_SETUP_UNAVAILABLE", 503);
  }
}
