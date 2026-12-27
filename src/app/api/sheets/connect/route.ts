import { NextResponse } from "next/server";
import {
  createTemplateSpreadsheet,
  findZippSpreadsheets,
  getHeaderRow,
  getSpreadsheetMeta,
  pickBestZippSheet,
  SheetsApiError,
  SheetsAuthError,
  type DriveSpreadsheetHit,
} from "@/lib/google/sheets";
import { peekGoogleUserId, hasTokens } from "@/lib/google/token-store";
import {
  buildDefaultMap,
  buildZippSheetTitle,
  PERSONAL_EXPENSE_HEADERS,
} from "@/lib/google/templates";
import {
  saveWorkspace,
  loadWorkspaceForUser,
  workspacePublic,
  type TemplateId,
  type WorkspaceConfig,
} from "@/lib/google/workspace-store";

import { claimLocalSheetCreate, localSheetCreateDirectory, localSheetCreateTrace } from "@/lib/google/local-sheet-create";

export const runtime = "nodejs";

type ConnectBody = {
  /** When set, connect this spreadsheet (user picked from candidates). */
  spreadsheetId?: string;
  /**
   * "find" (default) only finds; "create" makes a new sheet; "list" returns
   * the choices. Find never creates.
   */
  mode?: "find" | "create" | "list";
  /** Template for a newly created sheet (mode "create"). */
  templateId?: TemplateId;
  /** Display name for a new sheet (required for mode "create"). */
  sheetName?: string;
};

async function persistConnection(input: {
  googleUserId: string;
  spreadsheetId: string;
  title: string;
  sheetTab: string;
  headers: string[];
  created: boolean;
  templateId?: TemplateId;
}): Promise<{
  workspace: ReturnType<typeof workspacePublic>;
  created: boolean;
}> {
  const templateId = input.templateId ?? "resto-inventory";
  const { column_map, constants } = buildDefaultMap(templateId, input.headers);

  const ws = await saveWorkspace({
    google_user_id: input.googleUserId,
    spreadsheet_id: input.spreadsheetId,
    spreadsheet_title: input.title,
    sheet_tab: input.sheetTab,
    template_id: templateId,
    column_map,
    constants,
    staff_names: [],
    outlets: [],
    default_outlet: null,
    headers: input.headers,
  });

  return { workspace: workspacePublic(ws), created: input.created };
}

function sameHeaders(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((header, index) => header === b[index]);
}

async function connectById(spreadsheetId: string, googleUserId: string) {
  const meta = await getSpreadsheetMeta(spreadsheetId);
  const active = await loadWorkspaceForUser(googleUserId);
  const current = active?.spreadsheet_id === meta.spreadsheetId ? active : null;
  const sheetTab = current && meta.sheetTabs.includes(current.sheet_tab)
    ? current.sheet_tab
    : meta.sheetTabs[0] || "Sheet1";
  const headers = await getHeaderRow(meta.spreadsheetId, sheetTab);
  if (current && current.sheet_tab === sheetTab && sameHeaders(current.headers, headers)) {
    const workspace = current.spreadsheet_title === meta.title
      ? current
      : await saveWorkspace({ ...current, spreadsheet_title: meta.title, updated_at: undefined });
    return { workspace: workspacePublic(workspace), created: false };
  }
  const templateId = current?.template_id ?? (sameHeaders(headers, PERSONAL_EXPENSE_HEADERS) ? "personal-expense" : undefined);
  return persistConnection({
    googleUserId,
    spreadsheetId: meta.spreadsheetId,
    title: meta.title,
    sheetTab,
    headers,
    created: false,
    templateId,
  });
}

export async function POST(req: Request) {
  try {
    if (!(await hasTokens())) {
      return NextResponse.json(
        { ok: false, error: "Not signed in with Google." },
        { status: 401 }
      );
    }

    let body: ConnectBody = {};
    try {
      const text = await req.text();
      if (text.trim()) {
        const parsed: unknown = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }
        body = parsed as ConnectBody;
      }
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const googleUserId = await peekGoogleUserId();
    if (!googleUserId) {
      return NextResponse.json(
        { ok: false, error: "Not signed in with Google." },
        { status: 401 }
      );
    }

    // Explicit pick from candidate list (still no paste URL).
    if (typeof body.spreadsheetId === "string" && body.spreadsheetId.trim()) {
      const result = await connectById(body.spreadsheetId.trim(), googleUserId);
      return NextResponse.json({
        ok: true,
        created: result.created,
        workspace: result.workspace,
      });
    }

    // Force-create a new sheet for the chosen template + unique name.
    if (body.mode === "create") {
      const directory = localSheetCreateDirectory(req);
      if (directory && process.env.ZIPPP_LOCAL_SHEET_REOPEN_ONLY === "1") {
        return NextResponse.json({ ok: false, code: "SHEET_CREATE_DISABLED" }, { status: 403 });
      }
      const allowed: TemplateId[] = [
        "resto-inventory",
        "personal-expense",
        "sales-recap",
        "reimbursement",
        "custom",
      ];
      const templateId: TemplateId = allowed.includes(
        body.templateId as TemplateId
      )
        ? (body.templateId as TemplateId)
        : "resto-inventory";
      const title = buildZippSheetTitle(
        typeof body.sheetName === "string" ? body.sheetName : ""
      );
      if (!title) {
        return NextResponse.json(
          { ok: false, error: "Sheet name is required." },
          { status: 400 }
        );
      }
      if (directory) localSheetCreateTrace("submitted");
      const claim = directory ? await claimLocalSheetCreate(directory, googleUserId, title) : null;
      if (claim?.kind === "pending") {
        localSheetCreateTrace("pending");
        return NextResponse.json({ ok: false, code: "SHEET_CREATE_UNCONFIRMED" }, { status: 503 });
      }
      if (claim?.kind === "completed") {
        const current = await loadWorkspaceForUser(googleUserId);
        if (current?.spreadsheet_id === claim.spreadsheetId && current.template_id === templateId) {
          localSheetCreateTrace("replayed");
          return NextResponse.json({ ok: true, created: true, workspace: workspacePublic(current) });
        }
        localSheetCreateTrace("name-in-use");
        return NextResponse.json({ ok: false, duplicateName: true }, { status: 409 });
      }
      let taken: boolean;
      try {
        const existing = await findZippSpreadsheets();
        taken = existing.some((hit) => hit.name.trim().toLowerCase() === title.toLowerCase());
      } catch (error) {
        if (claim) {
          localSheetCreateTrace("precheck-failed");
          await claim.releaseBeforeCreate();
        }
        throw error;
      }
      if (taken) {
        if (claim) {
          localSheetCreateTrace("name-in-use");
          await claim.releaseBeforeCreate();
        }
        return NextResponse.json(
          {
            ok: false,
            error: "A sheet with that name already exists. Pick another name.",
            duplicateName: true,
          },
          { status: 409 }
        );
      }
      try {
        const { meta, sheetTab, headers } = await createTemplateSpreadsheet(templateId, title);
        const result = await persistConnection({
          googleUserId,
          spreadsheetId: meta.spreadsheetId,
          title: meta.title,
          sheetTab,
          headers,
          created: true,
          templateId,
        });
        if (claim) {
          await claim.complete(meta.spreadsheetId);
          localSheetCreateTrace("connected");
        }
        return NextResponse.json({ ok: true, created: true, workspace: result.workspace });
      } catch (error) {
        if (!claim) throw error;
        // A create or a later setup step may already have succeeded. Keep the claim.
        localSheetCreateTrace("provider-unconfirmed");
        return NextResponse.json({ ok: false, code: "SHEET_CREATE_UNCONFIRMED" }, { status: 503 });
      }
    }

    // List the `[zippp]` sheets so the user can choose one.
    if (body.mode === "list") {
      const list = await findZippSpreadsheets();
      return NextResponse.json({
        ok: true,
        needsPick: true,
        candidates: list.map((h: DriveSpreadsheetHit) => ({
          id: h.id,
          name: h.name,
          modifiedTime: h.modifiedTime,
        })),
      });
    }

    // Find an existing `[zippp]` sheet. This branch never creates one; the
    // client asks the user to create a new sheet or connect an existing one.
    const hits = await findZippSpreadsheets();
    const pick = pickBestZippSheet(hits);

    if (pick === "need_pick") {
      return NextResponse.json({
        ok: false,
        needsPick: true,
        candidates: hits.map((h: DriveSpreadsheetHit) => ({
          id: h.id,
          name: h.name,
          modifiedTime: h.modifiedTime,
        })),
        error: "Multiple [zippp] sheets found. Pick one.",
      });
    }

    if (pick) {
      const result = await connectById(pick.id, googleUserId);
      return NextResponse.json({
        ok: true,
        created: false,
        workspace: result.workspace,
      });
    }

    // Nothing found. The client shows the setup choice.
    return NextResponse.json({ ok: true, none: true, candidates: [] });
  } catch (err) {
    if (err instanceof SheetsAuthError) {
      return NextResponse.json(
        { ok: false, error: err.message, needsReconsent: true },
        { status: 401 }
      );
    }
    if (err instanceof SheetsApiError) {
      return NextResponse.json(
        { ok: false, error: err.message },
        { status: err.status >= 400 && err.status < 600 ? err.status : 400 }
      );
    }
    console.error("POST /api/sheets/connect failed");
    return NextResponse.json(
      { ok: false, error: "Failed to connect spreadsheet." },
      { status: 500 }
    );
  }
}
