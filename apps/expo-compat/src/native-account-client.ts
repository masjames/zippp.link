// Opt-in development pairing transport. Google credentials stay with the Web server.
const DEFAULT_ORIGIN = "http://127.0.0.1:4320";

type StoredSession = { bearer: string; deviceId: string; expiresAt: number };
export type NativeAccount = { workspaceTitle: string | null };
export type NativeSheetCandidate = { id: string; name: string };
export type NativeTotal = { currency: string; minor: string };
export type NativeLatest = { receiptId: string; occurredOn: string; amount: NativeTotal };
export type NativeSummary = {
  todayTotals: NativeTotal[]; weekTotals: NativeTotal[]; latest: NativeLatest[]; partial: boolean;
  lastSyncedAt: string; stale: boolean;
};
export type NativeExpenseInput = { amount: number; merchant?: string; category?: string; payment?: string; date: string; photo?: Uint8Array };
type NativeAccountState = { kind: "signedOut" | "awaitingGoogle" } | { kind: "connected"; account: NativeAccount };
type SessionStorage = {
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
  remove(): Promise<void>;
};
type GoogleHandoff = { storage: SessionStorage; newVerifier(): string; challenge(verifier: string): Promise<string> };
const proof = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const BROWSER_START = "http://localhost:3000/api/auth/native/start";

export class NativeAccountError extends Error {
  constructor(readonly reason: "code" | "unavailable" | "session" | "sheetName" | "sheetExists" | "sheetUnconfirmed" | "reconsent" | "sheetUnsupported" | "sheetMissing" | "noWorkspace" | "expenseInvalid" | "expenseUnconfirmed" | "noCredits" | "photoInvalid") { super(reason); }
}

function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function storedSession(value: unknown, now: number): StoredSession | null {
  const entry = object(value);
  if (!entry || typeof entry.bearer !== "string" || !/^[A-Za-z0-9._-]+$/.test(entry.bearer) || entry.bearer.length > 8192 ||
      typeof entry.deviceId !== "string" || !/^[A-Za-z0-9._-]{8,128}$/.test(entry.deviceId) ||
      typeof entry.expiresAt !== "number" || !Number.isSafeInteger(entry.expiresAt) || entry.expiresAt <= now) return null;
  return { bearer: entry.bearer, deviceId: entry.deviceId, expiresAt: entry.expiresAt };
}

export function createNativeAccountClient(
  storage: SessionStorage,
  platform: "android" | "ios",
  origin = DEFAULT_ORIGIN,
  request = fetch,
  now = () => Math.floor(Date.now() / 1000),
  google?: GoogleHandoff,
  pending?: SessionStorage,
) {
  if (!/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}$/.test(origin) || Number(new URL(origin).port) > 65535) {
    throw new NativeAccountError("unavailable");
  }

  async function call(path: string, init: RequestInit = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await request(`${origin}${path}`, { ...init, signal: controller.signal, redirect: "error" });
      return { status: response.status, body: object(await response.json().catch(() => null)) };
    } catch {
      throw new NativeAccountError("unavailable");
    } finally { clearTimeout(timer); }
  }

  async function readSession(): Promise<StoredSession | null> {
    const raw = await storage.read();
    if (raw === null) return null;
    let session: StoredSession | null = null;
    try { session = storedSession(JSON.parse(raw), now()); } catch { /* Invalid storage is signed out. */ }
    if (!session) await storage.remove();
    return session;
  }

  async function accountFor(session: StoredSession): Promise<NativeAccount | null> {
    const { status, body } = await call("/api/auth/mobile/me", { headers: { Authorization: `Bearer ${session.bearer}` } });
    if (status === 401) return null;
    if (status !== 200 || body?.ok !== true) throw new NativeAccountError("unavailable");
    if (body.device_id !== session.deviceId) return null;
    const workspace = object(body.workspace);
    return { workspaceTitle: workspace?.ready === true && typeof workspace.spreadsheet_title === "string" ? workspace.spreadsheet_title : null };
  }

  async function completeGoogle(): Promise<NativeAccountState> {
    const raw = await google?.storage.read();
    if (!google || !raw) return { kind: "signedOut" };
    let pending: Record<string, unknown> | null = null;
    try { pending = object(JSON.parse(raw)); } catch { /* Invalid storage is signed out. */ }
    if (!pending || !proof(pending.ticket) || !proof(pending.verifier) || typeof pending.expiresAt !== "number" || pending.expiresAt <= now()) {
      await google.storage.remove();
      return { kind: "signedOut" };
    }
    const { status, body } = await call("/api/auth/native/redeem", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket: pending.ticket, verifier: pending.verifier }),
    });
    if (status === 202) return { kind: "awaitingGoogle" };
    if (status === 410) {
      await google.storage.remove();
      return { kind: "signedOut" };
    }
    const session = storedSession({ bearer: body?.token, deviceId: object(body?.device)?.id, expiresAt: body?.expires_at }, now());
    if (status !== 200 || body?.ok !== true || !session) throw new NativeAccountError("unavailable");
    await google.storage.remove();
    const account = await accountFor(session);
    if (!account) throw new NativeAccountError("unavailable");
    await storage.write(JSON.stringify(session));
    return { kind: "connected", account };
  }

  async function nativeSheetResult(result: Awaited<ReturnType<typeof call>>) {
    if (result.body?.code === "GOOGLE_RECONSENT") throw new NativeAccountError("reconsent");
    if (result.status === 401) {
      await storage.remove();
      throw new NativeAccountError("session");
    }
    if (result.body?.code === "SHEET_NOT_FOUND") throw new NativeAccountError("sheetMissing");
    if (result.body?.code === "SHEET_TEMPLATE_UNSUPPORTED") throw new NativeAccountError("sheetUnsupported");
    if (result.body?.code === "SHEET_CREATE_UNCONFIRMED") throw new NativeAccountError("sheetUnconfirmed");
    if (result.status === 409) throw new NativeAccountError("sheetExists");
    if (![200, 201].includes(result.status) || result.body?.ok !== true) throw new NativeAccountError("unavailable");
    return result.body;
  }

  return {
    async beginGoogle(): Promise<string> {
      if (!google || platform !== "android" || await readSession()) throw new NativeAccountError("unavailable");
      const verifier = google.newVerifier();
      if (!proof(verifier)) throw new NativeAccountError("unavailable");
      const { status, body } = await call("/api/auth/native/begin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challenge: await google.challenge(verifier) }),
      });
      if (status !== 201 || body?.ok !== true || !proof(body.ticket)) throw new NativeAccountError("unavailable");
      await google.storage.write(JSON.stringify({ ticket: body.ticket, verifier, expiresAt: now() + 600 }));
      return `${BROWSER_START}?ticket=${body.ticket}`;
    },
    async load(): Promise<NativeAccountState> {
      const session = await readSession();
      if (!session) return completeGoogle();
      const account = await accountFor(session);
      if (account) return { kind: "connected", account };
      await storage.remove();
      return { kind: "signedOut" };
    },
    async pair(raw: string): Promise<NativeAccount> {
      if (await readSession()) throw new NativeAccountError("unavailable");
      const code = raw.trim().toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1").replace(/U/g, "V");
      if (!/^[0-9A-HJKMNP-TV-Z]{8}$/.test(code)) throw new NativeAccountError("code");
      const { status, body } = await call("/api/auth/pair/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pairing_code: code, platform }),
      });
      if (status === 401 && body?.code === "INVALID_PAIRING_CODE") throw new NativeAccountError("code");
      const session = storedSession({ bearer: body?.token, deviceId: object(body?.device)?.id, expiresAt: body?.expires_at }, now());
      if (status !== 200 || body?.ok !== true || !session) throw new NativeAccountError("unavailable");
      const account = await accountFor(session);
      if (!account) throw new NativeAccountError("unavailable");
      await storage.write(JSON.stringify(session));
      return account;
    },
    async ownedSheets(): Promise<NativeSheetCandidate[]> {
      const session = await readSession();
      if (!session) throw new NativeAccountError("session");
      const data = await nativeSheetResult(await call("/api/sheets/native-existing", { headers: { Authorization: `Bearer ${session.bearer}` } }));
      if (!Array.isArray(data.candidates)) throw new NativeAccountError("unavailable");
      return data.candidates.flatMap((value: unknown) => {
        const item = object(value);
        return item && typeof item.id === "string" && /^[A-Za-z0-9_-]{1,150}$/.test(item.id) && typeof item.name === "string"
          ? [{ id: item.id, name: item.name }] : [];
      });
    },
    async attachSheet(spreadsheetId: string): Promise<NativeAccount> {
      const session = await readSession();
      if (!session) throw new NativeAccountError("session");
      const data = await nativeSheetResult(await call("/api/sheets/native-existing", {
        method: "POST", headers: { Authorization: `Bearer ${session.bearer}`, "Content-Type": "application/json" },
        body: JSON.stringify({ spreadsheetId }),
      }));
      const account = await accountFor(session);
      if (!account) {
        await storage.remove();
        throw new NativeAccountError("session");
      }
      if (!account.workspaceTitle || account.workspaceTitle !== data.workspaceTitle) throw new NativeAccountError("unavailable");
      return account;
    },
    async createSheet(sheetName: string): Promise<NativeAccount> {
      const name = sheetName.trim();
      if (!name || name.length > 80) throw new NativeAccountError("sheetName");
      const session = await readSession();
      if (!session) throw new NativeAccountError("session");
      let result: Awaited<ReturnType<typeof call>>;
      try {
        result = await call("/api/sheets/native-setup", {
          method: "POST",
          headers: { Authorization: `Bearer ${session.bearer}`, "Content-Type": "application/json" },
          body: JSON.stringify({ sheetName: name }),
        });
      } catch {
        throw new NativeAccountError("sheetUnconfirmed");
      }
      const data = await nativeSheetResult(result);
      if (typeof data.workspaceTitle !== "string") throw new NativeAccountError("unavailable");
      let account: NativeAccount | null;
      try { account = await accountFor(session); }
      catch { throw new NativeAccountError("sheetUnconfirmed"); }
      if (!account) {
        await storage.remove();
        throw new NativeAccountError("session");
      }
      if (account.workspaceTitle !== data.workspaceTitle) throw new NativeAccountError("sheetUnconfirmed");
      return account;
    },
    async summary(timeZone: string, refresh = false): Promise<NativeSummary> {
      const session = await readSession();
      if (!session) throw new NativeAccountError("session");
      const query = new URLSearchParams({ timeZone, ...(refresh ? { refresh: "1" } : {}) });
      const { status, body } = await call(`/api/cashflow/legacy-summary?${query}`, { headers: { Authorization: `Bearer ${session.bearer}` } });
      if (body?.code === "GOOGLE_RECONSENT") throw new NativeAccountError("reconsent");
      if (status === 401) { await storage.remove(); throw new NativeAccountError("session"); }
      if (status === 404 && body?.code === "NO_WORKSPACE") throw new NativeAccountError("noWorkspace");
      if (body?.code === "UNSUPPORTED_TEMPLATE") throw new NativeAccountError("sheetUnsupported");
      const summary = object(body?.summary), freshness = object(body?.freshness);
      const totals = (value: unknown): NativeTotal[] => Array.isArray(value) ? value.flatMap((item) => {
        const t = object(item);
        return t && typeof t.currency === "string" && typeof t.minor === "string" && /^-?\d+$/.test(t.minor) ? [{ currency: t.currency, minor: t.minor }] : [];
      }) : [];
      if (status !== 200 || body?.ok !== true || !summary || !freshness || typeof freshness.lastSyncedAt !== "string") throw new NativeAccountError("unavailable");
      const latest = Array.isArray(summary.latest) ? summary.latest.flatMap((item: unknown) => {
        const l = object(item); const amount = l && totals([l.amount])[0];
        return l && amount && typeof l.receiptId === "string" && typeof l.occurredOn === "string" ? [{ receiptId: l.receiptId, occurredOn: l.occurredOn, amount }] : [];
      }) : [];
      return { todayTotals: totals(summary.todayTotals), weekTotals: totals(summary.weekTotals), latest, partial: summary.partial === true,
        lastSyncedAt: freshness.lastSyncedAt, stale: freshness.stale === true };
    },
    /**
     * Record one manual expense in the user's Sheet. The scan id is kept on the
     * device until the server confirms, so a retry after a lost response reuses
     * it and the server's Receipt ID check prevents a second row.
     */
    async recordExpense(input: NativeExpenseInput): Promise<{ duplicate: boolean }> {
      const merchant = input.merchant?.trim() || null, category = input.category?.trim() || null, payment = input.payment?.trim() || null;
      if (!Number.isSafeInteger(input.amount) || input.amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
          (merchant && merchant.length > 120) || (category && category.length > 80)) throw new NativeAccountError("expenseInvalid");
      const session = await readSession();
      if (!session) throw new NativeAccountError("session");
      const photo = input.photo;
      if (photo && (photo.length < 4 || photo.length > 5 * 1024 * 1024 || photo[0] !== 0xff || photo[1] !== 0xd8)) throw new NativeAccountError("photoInvalid");
      const payload = { amount: input.amount, merchant, category, payment, date: input.date, photoBytes: photo?.length ?? 0 };
      const fingerprint = JSON.stringify(payload);
      let scanId: string | null = null;
      let photoFileId: string | null = null;
      const saved = await pending?.read();
      if (saved) {
        try {
          const p = object(JSON.parse(saved));
          if (p?.fingerprint === fingerprint && typeof p.scanId === "string") {
            scanId = p.scanId;
            photoFileId = typeof p.photoFileId === "string" ? p.photoFileId : null;
          }
        } catch { /* replaced below */ }
      }
      const auth = { Authorization: `Bearer ${session.bearer}` };
      if (!scanId) {
        const issued = await call("/api/scan/manual", { method: "POST", headers: auth });
        if (issued.status === 401) { await storage.remove(); throw new NativeAccountError("session"); }
        if (issued.status !== 200 || issued.body?.ok !== true || typeof issued.body.scanId !== "string") throw new NativeAccountError("unavailable");
        scanId = issued.body.scanId;
        await pending?.write(JSON.stringify({ scanId, fingerprint }));
      }
      if (photo && !photoFileId) {
        let uploaded: Awaited<ReturnType<typeof call>>;
        try {
          uploaded = await call(`/api/receipts/file?receiptId=${encodeURIComponent(scanId as string)}`, {
            method: "POST", headers: { ...auth, "Content-Type": "image/jpeg" }, body: photo.buffer.slice(photo.byteOffset, photo.byteOffset + photo.byteLength) as ArrayBuffer,
          });
        } catch { throw new NativeAccountError("expenseUnconfirmed"); }
        if (uploaded.body?.code === "GOOGLE_RECONSENT") throw new NativeAccountError("reconsent");
        if (uploaded.status === 401) { await storage.remove(); throw new NativeAccountError("session"); }
        if (uploaded.status === 415 || uploaded.status === 413) throw new NativeAccountError("photoInvalid");
        if (uploaded.status !== 200 || uploaded.body?.ok !== true || typeof uploaded.body.fileId !== "string") throw new NativeAccountError("expenseUnconfirmed");
        photoFileId = uploaded.body.fileId;
        await pending?.write(JSON.stringify({ scanId, fingerprint, photoFileId }));
      }
      let result: Awaited<ReturnType<typeof call>>;
      try {
        result = await call("/api/sheets/append", {
          method: "POST", headers: { ...auth, "Content-Type": "application/json" },
          body: JSON.stringify({
            scanId, payment, ...(photoFileId ? { photoFileId } : {}),
            receipt: { merchant, date: input.date, currency: "IDR", category,
              line_items: [{ description: null, qty: 1, unit_price: input.amount, amount: input.amount }],
              subtotal: input.amount, tax: null, total: input.amount },
          }),
        });
      } catch { throw new NativeAccountError("expenseUnconfirmed"); }
      const code = result.body?.code;
      if (code === "GOOGLE_RECONSENT") throw new NativeAccountError("reconsent");
      if (result.status === 401) { await storage.remove(); throw new NativeAccountError("session"); }
      if (code === "NO_WORKSPACE") { await pending?.remove(); throw new NativeAccountError("noWorkspace"); }
      if (code === "NO_CREDITS" || code === "PLAN_LIMIT") { await pending?.remove(); throw new NativeAccountError("noCredits"); }
      if (result.status === 400) { await pending?.remove(); throw new NativeAccountError("expenseInvalid"); }
      if (result.status !== 200 || result.body?.ok !== true) throw new NativeAccountError("expenseUnconfirmed");
      await pending?.remove();
      return { duplicate: result.body.duplicate === true };
    },
    async disconnectSheet(): Promise<NativeAccount> {
      const session = await readSession();
      if (!session) throw new NativeAccountError("session");
      const { status, body } = await call("/api/sheets/disconnect", { method: "POST", headers: { Authorization: `Bearer ${session.bearer}` } });
      if (status === 401) { await storage.remove(); throw new NativeAccountError("session"); }
      if (status !== 200 || body?.ok !== true) throw new NativeAccountError("unavailable");
      await pending?.remove();
      const account = await accountFor(session);
      if (!account) { await storage.remove(); throw new NativeAccountError("session"); }
      if (account.workspaceTitle) throw new NativeAccountError("unavailable");
      return account;
    },
    async signOut(): Promise<void> {
      const session = await readSession();
      if (!session) return;
      const { status, body } = await call("/api/auth/logout", { method: "POST", headers: { Authorization: `Bearer ${session.bearer}` } });
      if (status !== 401 && (status !== 200 || body?.ok !== true)) throw new NativeAccountError("unavailable");
      await storage.remove();
    },
  };
}
