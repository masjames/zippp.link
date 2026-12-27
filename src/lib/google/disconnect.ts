import { invalidateLedgerCache } from "./ledger-cache";
import { sessionUserId } from "./session";
import { deleteWorkspaceForUser } from "./workspace-store";
import { deleteLedgerConnection } from "../ledger/connection-store";

/**
 * Disconnect: forget ZIPPP's link to the user's Sheet and drop cached reads.
 * The user's Sheet and Drive files are never touched.
 */
export async function disconnectSheet(userId: string): Promise<boolean> {
  const removed = await deleteWorkspaceForUser(userId);
  if (removed?.spreadsheet_id) await invalidateLedgerCache(userId, removed.spreadsheet_id);
  const ledger = await deleteLedgerConnection(userId);
  return removed !== null || ledger;
}

/** Web cookie session variant of disconnectSheet. */
export async function disconnectSessionSheet(): Promise<void> {
  const userId = await sessionUserId();
  if (userId) await disconnectSheet(userId);
}
