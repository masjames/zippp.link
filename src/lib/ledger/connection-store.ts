import { promises as fs } from "fs";
import path from "path";
import { remoteTextStore } from "../google/kv";

/** Dark unless explicitly enabled. Never on in production until separately approved. */
export function connectedLedgerEnabled(): boolean {
  return process.env.ZIPPP_CONNECTED_LEDGER === "1";
}

/** Which Sheet holds a user's ledger. Metadata only: no financial values. */
export type LedgerConnection = { userId: string; spreadsheetId: string; title: string; updatedAt: string };

const safe = (v: string) => v.replace(/[^A-Za-z0-9._-]/g, "_");
const key = (userId: string) => `ledger-connection/${safe(userId)}.json`;
const file = (userId: string) => path.join(process.env.ZIPPP_DATA_DIR || path.join(process.cwd(), ".data"), `ledger-connection-${safe(userId)}.json`);

export async function loadLedgerConnection(userId: string): Promise<LedgerConnection | null> {
  const remote = remoteTextStore();
  let raw: string | null;
  if (remote) raw = await remote.readText(key(userId));
  else {
    try { raw = await fs.readFile(file(userId), "utf8"); }
    catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return null; throw e; }
  }
  if (!raw) return null;
  const parsed = JSON.parse(raw) as LedgerConnection | null;
  return parsed && parsed.userId === userId && typeof parsed.spreadsheetId === "string" ? parsed : null;
}

async function write(userId: string, value: LedgerConnection | null): Promise<void> {
  const remote = remoteTextStore();
  const text = JSON.stringify(value);
  if (remote) return remote.writeText(key(userId), text);
  const target = file(userId);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(`${target}.tmp`, text, { mode: 0o600 });
  await fs.rename(`${target}.tmp`, target);
}

export async function saveLedgerConnection(c: Omit<LedgerConnection, "updatedAt">): Promise<LedgerConnection> {
  const record = { ...c, updatedAt: new Date().toISOString() };
  await write(c.userId, record);
  return record;
}
export async function deleteLedgerConnection(userId: string): Promise<boolean> {
  const had = (await loadLedgerConnection(userId)) !== null;
  await write(userId, null);
  return had;
}
