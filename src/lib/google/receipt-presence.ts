import type { WorkspaceConfig } from "./workspace-store";

export type ColumnReader = (
  spreadsheetId: string,
  sheetTab: string,
  columnIndex: number,
  userId: string
) => Promise<string[]>;

/**
 * Check the user's Sheet (the canonical ledger) for rows already carrying this
 * Receipt ID. Returns null when the workspace has no Receipt ID column, so the
 * caller cannot use the Sheet as an idempotency record.
 */
export async function receiptAlreadyInSheet(
  workspace: Pick<WorkspaceConfig, "spreadsheet_id" | "sheet_tab" | "column_map" | "headers">,
  receiptId: string,
  userId: string,
  read: ColumnReader
): Promise<boolean | null> {
  const header = workspace.column_map.receipt_id;
  if (!header) return null;
  const index = workspace.headers.indexOf(header);
  if (index < 0 || workspace.headers.lastIndexOf(header) !== index) return null;
  const column = await read(workspace.spreadsheet_id, workspace.sheet_tab, index, userId);
  if ((column[0] ?? "") !== header) return null;
  return column.slice(1).includes(receiptId);
}
