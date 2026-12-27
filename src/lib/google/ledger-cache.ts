import { billingConfigured, command } from "@/lib/billing/redis";
import { decryptSecret, encryptionKey, encryptSecret } from "./crypto";

/**
 * Disposable read cache of a user's Sheet values. Never authoritative: the
 * user's Sheet is the ledger. Entries are scoped by user and spreadsheet,
 * expire quickly, are deleted after successful writes and on disconnect.
 * Remote storage is used only when encryption is configured; otherwise the
 * cache stays in process memory.
 */

export const LEDGER_FRESH_MS = 2 * 60 * 1000;
export const LEDGER_STALE_TTL_S = 24 * 60 * 60;

export type LedgerEntry = { values: unknown[][]; fetchedAt: number };
export type LedgerCacheStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
};

const memory = new Map<string, { value: string; expires: number }>();
export const memoryStore: LedgerCacheStore = {
  async get(key) {
    const hit = memory.get(key);
    if (!hit) return null;
    if (hit.expires <= Date.now()) { memory.delete(key); return null; }
    return hit.value;
  },
  async set(key, value, ttl) { memory.set(key, { value, expires: Date.now() + ttl * 1000 }); },
  async del(key) { memory.delete(key); },
};

const remoteStore: LedgerCacheStore = {
  async get(key) { const v = await command(["GET", key]); return typeof v === "string" ? decryptSecret(v) : null; },
  async set(key, value, ttl) { await command(["SET", key, encryptSecret(value), "EX", ttl]); },
  async del(key) { await command(["DEL", key]); },
};

let override: LedgerCacheStore | null = null;
/** Test hook. */
export function setLedgerCacheStore(store: LedgerCacheStore | null): void { override = store; }

/** The same disposable store (memory, or encrypted remote when configured) for other short-lived user data. */
export function disposableStore(): LedgerCacheStore { return store(); }

function store(): LedgerCacheStore {
  if (override) return override;
  return billingConfigured() && encryptionKey() ? remoteStore : memoryStore;
}

const safe = (v: string) => v.replace(/[^A-Za-z0-9._-]/g, "_");
export const ledgerKey = (userId: string, spreadsheetId: string) => `ledger:v1:${safe(userId)}:${safe(spreadsheetId)}`;

export async function readLedgerCache(userId: string, spreadsheetId: string): Promise<LedgerEntry | null> {
  try {
    const raw = await store().get(ledgerKey(userId, spreadsheetId));
    if (!raw) return null;
    const entry = JSON.parse(raw) as LedgerEntry;
    return Array.isArray(entry?.values) && typeof entry.fetchedAt === "number" ? entry : null;
  } catch {
    return null; // A cache failure is a miss, never an error for the user.
  }
}

export async function writeLedgerCache(userId: string, spreadsheetId: string, values: unknown[][], now = Date.now()): Promise<void> {
  try {
    await store().set(ledgerKey(userId, spreadsheetId), JSON.stringify({ values, fetchedAt: now }), LEDGER_STALE_TTL_S);
  } catch { /* non-fatal */ }
}

export async function invalidateLedgerCache(userId: string, spreadsheetId: string): Promise<void> {
  try { await store().del(ledgerKey(userId, spreadsheetId)); } catch { /* entry expires on its own */ }
}
