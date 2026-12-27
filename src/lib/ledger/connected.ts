// Connected ledger: the user's own Sheet is the store. ZIPPP keeps no copy.
import { createHash } from "node:crypto";
import { applyLedgerCommand, fail, LedgerError, object, type JsonObject, type LedgerDeps } from "./commands.ts";
import { parseWorkbook, serializeWorkbook, TABS, type Op, type TabKey, type Workbook } from "./sheet-format.ts";
import type { DemoState } from "../../../apps/expo-compat/src/demo-api.ts";

export type LedgerIO = {
  read(): Promise<Partial<Record<TabKey, unknown[][]>>>;
  readRevision(): Promise<number>;
  /** Replace tab contents in one request; rows beyond the new length are blanked. */
  write(next: Workbook, previousRows: Partial<Record<TabKey, number>>): Promise<void>;
};
export type LedgerSnapshot = { state: DemoState; revision: number; updatedAt: string; entityId?: string | null; replayed?: boolean };

const locks = new Map<string, Promise<unknown>>();
async function withLock<T>(key: string, run: () => Promise<T>): Promise<T> {
  const prior = locks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const chained = prior.then(() => gate);
  locks.set(key, chained);
  await prior.catch(() => {});
  try { return await run(); }
  finally { release(); if (locks.get(key) === chained) locks.delete(key); }
}

const fingerprintOf = (command: JsonObject) => createHash("sha256").update(JSON.stringify(command)).digest("hex");
const rowCounts = (values: Partial<Record<TabKey, unknown[][]>>) =>
  Object.fromEntries((Object.keys(TABS) as TabKey[]).map((k) => [k, values[k]?.length ?? 0])) as Record<TabKey, number>;

export async function readLedger(io: LedgerIO): Promise<LedgerSnapshot> {
  const { state, revision, updatedAt } = parseWorkbook(await io.read());
  return { state, revision, updatedAt };
}

/**
 * Apply one command with an idempotency key. A repeated key with the same
 * command replays the current state; a different command under the same key
 * is a conflict. Writes only if the Sheet revision did not move meanwhile.
 */
export async function mutateLedger(io: LedgerIO, lockKey: string, key: string, rawCommand: unknown, now = () => new Date(),
  extra: Omit<LedgerDeps, "mode"> = {}): Promise<LedgerSnapshot> {
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(key)) fail("INVALID_IDEMPOTENCY_KEY");
  const command = object(rawCommand);
  const fingerprint = fingerprintOf(command);
  return withLock(lockKey, async () => {
    const values = await io.read();
    const current = parseWorkbook(values);
    const prior = current.ops.find((op) => op.key === key);
    if (prior) {
      if (prior.fingerprint !== fingerprint) fail("IDEMPOTENCY_CONFLICT", 409);
      return { state: current.state, revision: current.revision, updatedAt: current.updatedAt, entityId: prior.entity, replayed: true };
    }
    const { next, entityId } = applyLedgerCommand(current.state, command, { ...extra, mode: "connected" });
    const updatedAt = now().toISOString();
    const revision = current.revision + (next === current.state ? 0 : 1);
    const ops: Op[] = [...current.ops, { key, fingerprint, entity: entityId, at: updatedAt }];
    if (await io.readRevision() !== current.revision) fail("LEDGER_CHANGED", 409);
    await io.write(serializeWorkbook(next, revision, updatedAt, ops), rowCounts(values));
    return { state: next, revision, updatedAt, entityId, replayed: next === current.state };
  });
}

export { LedgerError };
