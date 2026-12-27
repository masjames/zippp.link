export const STATEMENT_MAX_BYTES = 256 * 1024;
export const STATEMENT_MAX_ROWS = 100;

export type StatementRow = {
  index: number;
  date: string;
  title: string;
  amount: number;
  kind: "income" | "expense";
  category: string;
  duplicate: boolean;
};

export type StatementPreview = {
  id: string;
  accountId: string;
  rows: StatementRow[];
  invalidRows: number[];
};
