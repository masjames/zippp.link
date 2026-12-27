import { connectedHeaders, ledgerBaseUrl } from "./connected-session";

export type LedgerCandidate = { id: string; name: string };
export type SetupResult = { ok: true; title: string } | { ok: false; code: string };

async function call(method: "GET" | "POST", body?: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${ledgerBaseUrl}/setup`, {
      method, signal: controller.signal, credentials: ledgerBaseUrl.startsWith("/") ? "same-origin" : "omit",
      headers: { "Content-Type": "application/json", ...(await connectedHeaders()) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
    return { status: response.status, payload };
  } finally { clearTimeout(timer); }
}

/** Owned ZIPPP ledgers the server could read, or the existing connection. */
export async function loadLedgerSetup(): Promise<{ connected: boolean; candidates: LedgerCandidate[] } | { code: string }> {
  try {
    const { status, payload } = await call("GET");
    if (status !== 200 || payload.ok !== true) return { code: typeof payload.code === "string" ? payload.code : "SETUP_UNAVAILABLE" };
    const candidates = Array.isArray(payload.candidates) ? payload.candidates.flatMap((c: unknown) => {
      const item = c as Record<string, unknown> | null;
      return item && typeof item.id === "string" && typeof item.name === "string" ? [{ id: item.id, name: item.name }] : [];
    }) : [];
    return { connected: payload.connected !== null && payload.connected !== undefined, candidates };
  } catch { return { code: "SETUP_UNAVAILABLE" }; }
}

export async function submitLedgerSetup(body: { action: "create"; title: string } | { action: "attach"; spreadsheetId: string }): Promise<SetupResult> {
  try {
    const { status, payload } = await call("POST", body);
    if ((status === 200 || status === 201) && payload.ok === true && typeof payload.title === "string") return { ok: true, title: payload.title };
    return { ok: false, code: typeof payload.code === "string" ? payload.code : "SETUP_UNAVAILABLE" };
  } catch {
    // A create whose response was lost is uncertain: never retry it automatically.
    return { ok: false, code: body.action === "create" ? "SHEET_CREATE_UNCONFIRMED" : "SETUP_UNAVAILABLE" };
  }
}
