import { googleUserFetch } from "../google/sheets";
import { disposableStore } from "../google/ledger-cache";
import { TABS, type TabKey, type Workbook } from "./sheet-format.ts";
import type { LedgerIO } from "./connected.ts";

const BASE = "https://sheets.googleapis.com/v4/spreadsheets";
const DRIVE = "https://www.googleapis.com/drive/v3/files";
/** Copy of the Sheet values, valid only for the Drive version it was read at. Disposable, per user and Sheet. */
const CACHE_TTL_S = 60 * 60;
type Values = Partial<Record<TabKey, unknown[][]>>;
const cacheKey = (userId: string, spreadsheetId: string) =>
  `ledger-values:v1:${userId.replace(/[^A-Za-z0-9._-]/g, "_")}:${spreadsheetId.replace(/[^A-Za-z0-9._-]/g, "_")}`;
const revisionOf = (values: Values) => Number((values.settings ?? []).find((r) => String(r[0]) === "revision")?.[1] ?? 0);
const keys = Object.keys(TABS) as TabKey[];
const range = (tab: string, cell = "") => `'${tab.replace(/'/g, "''")}'${cell}`;

/**
 * Google Sheets adapter acting as the given user. RAW writes: nothing is evaluated as a formula.
 * Drive's file `version` changes on every edit, including edits the person makes in Sheets. It lets a
 * load reuse the last values when nothing changed, and lets a write refuse when anything changed since
 * the read (`LEDGER_CHANGED`). Without a version (no Drive access to this file), it reads the whole
 * Sheet and checks the revision cell, as before. Only tabs whose rows changed are written.
 */
export function googleLedgerIO(userId: string, spreadsheetId: string): LedgerIO {
  const id = encodeURIComponent(spreadsheetId);
  const key = cacheKey(userId, spreadsheetId);
  let readAt: { version: string | null; revision: number; values: Values } | null = null;

  async function version(): Promise<string | null> {
    try {
      const file = await googleUserFetch<{ version?: string }>(`${DRIVE}/${id}?fields=version&supportsAllDrives=true`, { userId, cache: "no-store" });
      return typeof file.version === "string" && file.version ? file.version : null;
    } catch {
      return null; // No Drive access to this file (or an older grant): fall back to full reads.
    }
  }
  async function readAll(): Promise<Values> {
    const params = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE", majorDimension: "ROWS" });
    for (const k of keys) params.append("ranges", range(TABS[k].name));
    const data = await googleUserFetch<{ valueRanges?: { values?: unknown[][] }[] }>(`${BASE}/${id}/values:batchGet?${params}`, { userId, cache: "no-store" });
    return Object.fromEntries(keys.map((k, i) => [k, data.valueRanges?.[i]?.values ?? []]));
  }

  return {
    async read() {
      const v = await version();
      if (v) {
        try {
          const raw = await disposableStore().get(key);
          const hit = raw ? JSON.parse(raw) as { version: string; values: Values } : null;
          if (hit?.version === v && hit.values) { readAt = { version: v, revision: revisionOf(hit.values), values: hit.values }; return hit.values; }
        } catch { /* a cache failure is a miss */ }
      }
      const values = await readAll();
      readAt = { version: v, revision: revisionOf(values), values };
      // Stored under the version seen before reading; a later edit moves the version, so the next load refetches.
      if (v) await disposableStore().set(key, JSON.stringify({ version: v, values }), CACHE_TTL_S).catch(() => {});
      return values;
    },
    async readRevision() {
      if (readAt?.version) {
        // Any edit since the read, by ZIPPP or by the person in Sheets, moves the Drive version.
        return await version() === readAt.version ? readAt.revision : Number.NaN;
      }
      const params = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE" });
      const data = await googleUserFetch<{ values?: unknown[][] }>(`${BASE}/${id}/values/${encodeURIComponent(range(TABS.settings.name, "!A1:B3"))}?${params}`, { userId, cache: "no-store" });
      const row = (data.values ?? []).find((r) => String(r[0]) === "revision");
      return row ? Number(row[1]) : 0;
    },
    async write(next: Workbook, previousRows) {
      const before = readAt?.values;
      const data = keys.flatMap((k) => {
        const width = TABS[k].headers.length;
        const rows = next[k].map((r) => [...r, ...Array(Math.max(0, width - r.length)).fill("")]);
        for (let i = rows.length; i < (previousRows[k] ?? 0); i++) rows.push(Array(width).fill(""));
        if (before && sameRows(before[k] ?? [], rows, width)) return [];
        return [{ range: range(TABS[k].name, "!A1"), majorDimension: "ROWS", values: rows }];
      });
      await disposableStore().del(key).catch(() => {});
      if (!data.length) return;
      await googleUserFetch(`${BASE}/${id}/values:batchUpdate`, {
        method: "POST", userId, body: JSON.stringify({ valueInputOption: "RAW", data }),
      });
    },
  };
}

/** True when the Sheet already holds exactly these rows (cells compared as text, short rows padded). */
function sameRows(current: unknown[][], rows: unknown[][], width: number): boolean {
  const text = (v: unknown) => v === null || v === undefined ? "" : String(v);
  const length = Math.max(current.length, rows.length);
  for (let i = 0; i < length; i++) {
    for (let j = 0; j < width; j++) if (text(current[i]?.[j]) !== text(rows[i]?.[j])) return false;
  }
  return true;
}

/** Create the user's ledger workbook with all tabs and headers. Caller must have explicit user confirmation. */
export async function createLedgerWorkbook(userId: string, title: string, initial: Workbook): Promise<{ spreadsheetId: string; title: string }> {
  const created = await googleUserFetch<{ spreadsheetId?: string; properties?: { title?: string } }>(`${BASE}?fields=spreadsheetId,properties.title`, {
    method: "POST", userId,
    body: JSON.stringify({ properties: { title }, sheets: keys.map((k, index) => ({ properties: { title: TABS[k].name, index, hidden: k === "ops" } })) }),
  });
  if (!created.spreadsheetId) throw new Error("Ledger workbook was not created.");
  await googleLedgerIO(userId, created.spreadsheetId).write(initial, {});
  return { spreadsheetId: created.spreadsheetId, title: created.properties?.title ?? title };
}
