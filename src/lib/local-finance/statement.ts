import { parseTable } from "../import/parse-table";
import { isDemoReceiptDate, type DemoTransaction } from "../../../apps/expo-compat/src/demo-api.ts";
import { STATEMENT_MAX_BYTES, STATEMENT_MAX_ROWS, type StatementRow } from "../../../apps/expo-compat/src/statement-types.ts";

export const STATEMENT_BODY_LIMIT = Math.ceil(STATEMENT_MAX_BYTES / 3) * 4 + 2048;
const columns = ["date", "description", "amount", "category", "currency"] as const;
type Column = typeof columns[number];

export function statementKey(accountId: string, row: Pick<DemoTransaction, "date" | "title" | "amount" | "kind">): string {
  return JSON.stringify([accountId, row.date, row.kind, row.amount, row.title.trim().normalize("NFC").toLowerCase()]);
}

export function existingStatementKeys(transactions: DemoTransaction[]): Set<string> {
  return new Set(transactions.filter((row) => row.kind !== "transfer")
    .flatMap((row) => row.statementKey ? [row.statementKey, statementKey(row.accountId, row)] : [statementKey(row.accountId, row)]));
}

export async function parseStatement(bytes: Buffer, filename: string, maxAmount: number) {
  const { rows } = await parseTable(bytes, filename, {
    maxBytes: STATEMENT_MAX_BYTES, maxRows: STATEMENT_MAX_ROWS + 1, rejectExtraRows: true, maxCols: 21, maxUnzippedBytes: 8 * 1024 * 1024,
  });
  const [header, ...data] = rows;
  if (header.length > 20) throw new Error("STATEMENT_HEADERS");
  const labels = header.map((cell) => typeof cell === "string" ? cell.trim().toLowerCase() : "");
  for (const column of columns) if (labels.indexOf(column) !== labels.lastIndexOf(column)) throw new Error("STATEMENT_HEADERS");
  if (columns.slice(0, 3).some((column) => !labels.includes(column))) throw new Error("STATEMENT_HEADERS");
  const valid: StatementRow[] = [];
  const invalidRows: number[] = [];
  data.forEach((row, index) => {
    const cell = (column: Column) => labels.includes(column) ? row[labels.indexOf(column)] : undefined;
    const rawDate = cell("date");
    const date = rawDate instanceof Date && Number.isFinite(rawDate.getTime())
      ? rawDate.toISOString().slice(0, 10) : rawDate;
    const title = cell("description");
    const rawAmount = cell("amount");
    const amount = typeof rawAmount === "number" ? rawAmount :
      typeof rawAmount === "string" && /^[+-]?\d+$/.test(rawAmount) ? Number(rawAmount) : NaN;
    const category = cell("category") ?? "";
    const currency = cell("currency");
    const line = index + 1;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !isDemoReceiptDate(date) ||
        typeof title !== "string" || !title.trim() || title.length > 200 ||
        !Number.isSafeInteger(amount) || amount === 0 || Math.abs(amount) > maxAmount ||
        typeof category !== "string" || category.length > 200 ||
        (labels.includes("currency") && (typeof currency !== "string" || currency.toUpperCase() !== "IDR"))) {
      invalidRows.push(line);
      return;
    }
    valid.push({ index: line, date, title: title.trim(), amount: Math.abs(amount),
      kind: amount < 0 ? "expense" : "income", category: category.trim(), duplicate: false });
  });
  return { rows: valid, invalidRows };
}
