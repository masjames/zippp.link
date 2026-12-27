import { File } from "expo-file-system";
import { STATEMENT_MAX_BYTES } from "./statement-types";

export async function pickStatement(): Promise<{ filename: string; base64: string } | null> {
  const picked = await File.pickFileAsync({ mimeTypes: "*/*" });
  if (picked.canceled) return null;
  const file = picked.result;
  // Android document providers can return opaque content URIs without a filename.
  const mime = file.type?.toLowerCase();
  const extension = /\.(csv|xlsx)$/i.exec(file.name)?.[1]?.toLowerCase()
    ?? (mime === "text/csv" || mime === "text/comma-separated-values" ? "csv" : undefined)
    ?? (mime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ? "xlsx" : undefined);
  if (file.size <= 0 || file.size > STATEMENT_MAX_BYTES || !extension) {
    throw new Error("STATEMENT_FORMAT");
  }
  return { filename: `statement.${extension}`, base64: await file.base64() };
}
