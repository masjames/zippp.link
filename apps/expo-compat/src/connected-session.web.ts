/** Web uses the same-origin ZIPPP session cookie; no token reaches JavaScript. */
export const CONNECTED_SESSION_KEY = "web-cookie";
export const ledgerBaseUrl = "/api/ledger";
export async function connectedHeaders(): Promise<Record<string, string>> { return {}; }
