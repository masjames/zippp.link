import { disposableStore } from "../google/ledger-cache";
import type { StatementPreview } from "../../../apps/expo-compat/src/statement-types.ts";

/**
 * A parsed bank statement waiting for the person to choose rows. Disposable: scoped to the user and
 * their Sheet, expires after 15 minutes, deleted once imported. Stored in memory, or encrypted remotely
 * when encryption is configured. Never the ledger.
 */
export const STATEMENT_PREVIEW_TTL_S = 15 * 60;
const safe = (v: string) => v.replace(/[^A-Za-z0-9._-]/g, "_");
const key = (userId: string, spreadsheetId: string) => `statement:v1:${safe(userId)}:${safe(spreadsheetId)}`;

export async function saveStatementPreview(userId: string, spreadsheetId: string, preview: StatementPreview): Promise<void> {
  await disposableStore().set(key(userId, spreadsheetId), JSON.stringify(preview), STATEMENT_PREVIEW_TTL_S);
}

export async function loadStatementPreview(userId: string, spreadsheetId: string): Promise<StatementPreview | null> {
  try {
    const raw = await disposableStore().get(key(userId, spreadsheetId));
    const preview = raw ? JSON.parse(raw) as StatementPreview : null;
    return preview && typeof preview.id === "string" && Array.isArray(preview.rows) ? preview : null;
  } catch {
    return null; // Unreadable or expired: the import asks for a new review.
  }
}

export async function clearStatementPreview(userId: string, spreadsheetId: string): Promise<void> {
  try { await disposableStore().del(key(userId, spreadsheetId)); } catch { /* expires on its own */ }
}
