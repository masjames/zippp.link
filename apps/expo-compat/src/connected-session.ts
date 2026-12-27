import * as SecureStore from "expo-secure-store";

/** Native device session from Google sign-in (development loopback). Bearer stays in SecureStore. */
export const CONNECTED_SESSION_KEY = "zippp.dev.native-account.loopback.v1";
export const ledgerBaseUrl = "http://127.0.0.1:4320/api/ledger";

export async function connectedHeaders(): Promise<Record<string, string>> {
  const raw = await SecureStore.getItemAsync(CONNECTED_SESSION_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as { bearer?: unknown };
    return typeof parsed.bearer === "string" ? { Authorization: `Bearer ${parsed.bearer}` } : {};
  } catch { return {}; }
}
