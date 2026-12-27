import type { DemoState } from "./demo-api";
import type { StatementPreview } from "./statement-types";

export type LocalIdentity = "test-a" | "test-b";
export type LocalCommand = {
  type: "onboarding.complete" | "statement.import" | "settings.update" | "coaching.respond" | "wellbeing.checkin" | "goal.update" | "goal.contribute" | "cashflow.cycle" | "bill.create" | "bill.edit" | "bill.pay" | "cash.adjust" | "account.create" | "account.rename" | "account.transfer" | "transaction.create" | "transaction.edit" | "transaction.undo" | "receipt.mock" | "receipt.photo" | "receipt.update" | "receipt.approve" | "receipt.discard" | "fixtures.reset";
  input?: Record<string, unknown>;
  receiptId?: string;
  transactionId?: string;
  billId?: string;
};
export type LocalSnapshot = { state: DemoState; identity: LocalIdentity; spaceId: string; revision: number; updatedAt: string; entityId?: string; replayed?: boolean };
type Storage = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> };
type Pending = { key: string; command: LocalCommand };
export class LocalApiError extends Error {
  status: number;
  detail: Record<string, unknown>;
  constructor(code: string, status = 0, detail: Record<string, unknown> = {}) { super(code); this.status = status; this.detail = detail; }
}

export function isDefinitiveRejection(error: unknown): boolean {
  return error instanceof LocalApiError && error.status >= 400 && error.status < 500 && error.status !== 401 && error.status !== 429;
}

/** Auth for the command API: synthetic local session, or a real signed-in user. */
export type CommandAuth =
  | { kind: "local"; identity: LocalIdentity }
  | { kind: "connected"; headers: () => Promise<Record<string, string>>; credentials?: RequestCredentials };

export function createLocalFinanceClient(identity: LocalIdentity, storage: Storage, newId: () => string, baseUrl = "http://127.0.0.1:4318/api/local-finance") {
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+\/api\/local-finance$/.test(baseUrl)) throw new Error("LOCAL_URL_REQUIRED");
  return createCommandClient({ kind: "local", identity }, storage, newId, baseUrl, `zippp-synthetic-pending:${identity}`);
}

/** Connected ledger in the user's own Sheet. Same protocol and retry rules as local. */
export function createConnectedFinanceClient(storage: Storage, newId: () => string, baseUrl: string, headers: () => Promise<Record<string, string>>, ownerKey: string) {
  if (!/^(\/api\/ledger|http:\/\/127\.0\.0\.1:\d+\/api\/ledger)$/.test(baseUrl)) throw new Error("LEDGER_URL_REQUIRED");
  return createCommandClient({ kind: "connected", headers, credentials: baseUrl.startsWith("/") ? "same-origin" : "omit" }, storage, newId, baseUrl, `zippp-ledger-pending:${ownerKey}`);
}

function createCommandClient(auth: CommandAuth, storage: Storage, newId: () => string, baseUrl: string, pendingKey: string) {
  let session: { token: string; spaceId: string } | null = null;
  async function request<Result = LocalSnapshot>(path: string, body?: unknown, key?: string, retry = true): Promise<Result> {
    if (auth.kind === "local" && path !== "/session" && !session) {
      session = await request<{ token: string; spaceId: string }>("/session", { identity: auth.identity });
    }
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 15_000);
    try {
      const authHeaders = auth.kind === "local"
        ? (session ? { Authorization: `Bearer ${session.token}`, "X-Space-Id": session.spaceId } : {})
        : await auth.headers();
      const result = await fetch(baseUrl + path, { method: body ? "POST" : "GET", signal: abort.signal,
        ...(auth.kind === "connected" ? { credentials: auth.credentials } : {}),
        headers: { "Content-Type": "application/json", ...authHeaders, ...(key ? { "Idempotency-Key": key } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (auth.kind === "local" && result.status === 401 && path !== "/session" && retry) { session = null; return request<Result>(path, body, key, false); }
      const payload = await result.json();
      if (!result.ok) throw new LocalApiError(payload.code ?? "LOCAL_SERVICE_ERROR", result.status, payload);
      return payload;
    } finally { clearTimeout(timeout); }
  }
  async function pending(): Promise<Pending | null> {
    const raw = await storage.getItem(pendingKey);
    return raw ? JSON.parse(raw) as Pending : null;
  }
  async function deliver(item: Pending) {
    try {
      const result = await request("", item.command, item.key);
      await storage.removeItem(pendingKey);
      return result;
    } catch (error) {
      // A definitive rejection did not write. Unknown delivery retains the SAME key across restarts.
      if (isDefinitiveRejection(error)) await storage.removeItem(pendingKey);
      throw error;
    }
  }
  return {
    read: () => request(""), pending,
    previewStatement: (input: { filename: string; base64: string; accountId: string }) =>
      request<StatementPreview>("/statement", input),
    async submit(command: LocalCommand) {
      if (await pending()) throw new LocalApiError("PENDING_DELIVERY");
      const item = { key: newId(), command };
      await storage.setItem(pendingKey, JSON.stringify(item));
      return deliver(item);
    },
    async retry() {
      const item = await pending();
      const snapshot = item ? await deliver(item) : await request("");
      return { snapshot, command: item?.command };
    },
  };
}
