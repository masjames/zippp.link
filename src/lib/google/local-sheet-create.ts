import { createHash } from "node:crypto";
import { mkdir, open, readFile, unlink } from "node:fs/promises";
import path from "node:path";

export type LocalCreateClaim =
  | { kind: "pending" }
  | { kind: "completed"; spreadsheetId: string }
  | { kind: "claimed"; complete: (id: string) => Promise<void>; releaseBeforeCreate: () => Promise<void> };

/** The runner opts in with a private scratch directory. Never use this on a deployment. */
export function localSheetCreateDirectory(req: Request): string | null {
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL ||
      process.env.ZIPPP_LOCAL_SHEET_CREATE !== "1" || !process.env.ZIPPP_DATA_DIR) return null;
  const url = new URL(req.url);
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return null;
  return path.join(process.env.ZIPPP_DATA_DIR, "sheet-create-claims");
}

export function localSheetCreateTrace(event: "submitted" | "pending" | "replayed" | "precheck-failed" | "name-in-use" | "provider-unconfirmed" | "connected"): void {
  // These fixed labels are safe for the private runner to report. No account or workbook details.
  console.info(`ZIPPP_SHEET_SMOKE ${event}`);
}

export async function claimLocalSheetCreate(directory: string, owner: string, title: string): Promise<LocalCreateClaim> {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const digest = createHash("sha256").update(JSON.stringify([owner, title.toLowerCase()])).digest("hex");
  const file = path.join(directory, digest);
  try {
    const claim = await open(file, "wx", 0o600);
    try { await claim.sync(); } finally { await claim.close(); }
    const parent = await open(directory, "r");
    try { await parent.sync(); } finally { await parent.close(); }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    try {
      const stored: unknown = JSON.parse(await readFile(file, "utf8"));
      if (typeof stored === "string" && stored.trim()) return { kind: "completed", spreadsheetId: stored };
    } catch (readError) {
      if (!(readError instanceof SyntaxError) && (readError as NodeJS.ErrnoException).code !== "ENOENT") throw readError;
    }
    // Empty, incomplete, or lost completion is ambiguous, not permission to create again.
    return { kind: "pending" };
  }
  return {
    kind: "claimed",
    async complete(id) {
      const claim = await open(file, "r+");
      try { await claim.writeFile(JSON.stringify(id)); await claim.sync(); }
      finally { await claim.close(); }
    },
    async releaseBeforeCreate() { await unlink(file); },
  };
}
