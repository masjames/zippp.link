import { NextResponse } from "next/server";
import { resolveRequestUser } from "@/lib/auth/request-user";
import { matchesAppendOwner } from "@/lib/auth/append-owner";
import { dateInTimeZone, summarizeLegacyReceipts } from "@/lib/cashflow/legacy-summary";
import { readSheetValues, SheetsAuthError } from "@/lib/google/sheets";
import { loadWorkspaceForUser } from "@/lib/google/workspace-store";
import { LEDGER_FRESH_MS, readLedgerCache, writeLedgerCache } from "@/lib/google/ledger-cache";

export const runtime = "nodejs";

function failure(code: string, status: number) {
    return NextResponse.json({ ok: false, code }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(req: Request) {
    const { user } = await resolveRequestUser(req);
    if (!user) return failure("UNAUTHORIZED", 401);
    const params = new URL(req.url).searchParams;
    if (!matchesAppendOwner(user, params.get("expectedUserId"))) {
        return failure("OWNER_MISMATCH", 403);
    }

    const timeZone = params.get("timeZone");
    if (!timeZone) return failure("INVALID_TIMEZONE", 400);
    let today: string;
    try {
        today = dateInTimeZone(new Date(), timeZone);
    } catch {
        return failure("INVALID_TIMEZONE", 400);
    }
    const refresh = params.get("refresh") === "1";

    let workspace;
    try {
        workspace = await loadWorkspaceForUser(user.userId);
    } catch {
        return failure("SUMMARY_UNAVAILABLE", 503);
    }
    if (!workspace || workspace.google_user_id !== user.userId) return failure("NO_WORKSPACE", 404);
    if (workspace.template_id !== "personal-expense") return failure("UNSUPPORTED_TEMPLATE", 422);

    const cached = await readLedgerCache(user.userId, workspace.spreadsheet_id);
    const summarize = (values: unknown[][], fetchedAt: number, stale: boolean, source: "sheet" | "cache") =>
        NextResponse.json({
            ok: true,
            summary: summarizeLegacyReceipts(values, workspace.column_map, today),
            freshness: { lastSyncedAt: new Date(fetchedAt).toISOString(), stale, source },
        }, { headers: { "Cache-Control": "no-store" } });

    try {
        if (!refresh && cached && Date.now() - cached.fetchedAt < LEDGER_FRESH_MS) {
            return summarize(cached.values, cached.fetchedAt, false, "cache");
        }
        const values = await readSheetValues(workspace.spreadsheet_id, workspace.sheet_tab, user.userId);
        const now = Date.now();
        await writeLedgerCache(user.userId, workspace.spreadsheet_id, values, now);
        return summarize(values, now, false, "sheet");
    } catch (error) {
        if (error instanceof SheetsAuthError) return failure("GOOGLE_RECONSENT", 401);
        // Sheet unreachable: show the last copy, clearly marked stale, instead of inventing or hiding data.
        if (cached) {
            try { return summarize(cached.values, cached.fetchedAt, true, "cache"); } catch { /* fall through */ }
        }
        return failure("SUMMARY_UNAVAILABLE", 503);
    }
}
