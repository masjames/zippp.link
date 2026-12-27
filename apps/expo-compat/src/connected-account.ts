import * as SecureStore from "expo-secure-store";
import { File } from "expo-file-system";
import { connectedHeaders, CONNECTED_SESSION_KEY } from "./connected-session";

const ORIGIN = "http://127.0.0.1:4320";
async function post(path: string, init: RequestInit = {}) {
  const response = await fetch(`${ORIGIN}${path}`, { method: "POST", ...init, headers: { ...(await connectedHeaders()), ...(init.headers ?? {}) } });
  return { status: response.status, body: await response.json().catch(() => ({})) as Record<string, unknown> };
}

/** Unlink the Sheet from ZIPPP. The Sheet and Drive files stay in the user's Google account. */
export async function disconnectLedger(): Promise<boolean> {
  const { status, body } = await post("/api/sheets/disconnect");
  return status === 200 && body.ok === true;
}

/** Revoke this device's session, then forget it locally. */
export async function signOutConnected(): Promise<boolean> {
  const { status, body } = await post("/api/auth/logout");
  if (status !== 401 && !(status === 200 && body.ok === true)) return false;
  await SecureStore.deleteItemAsync(CONNECTED_SESSION_KEY);
  return true;
}

/** Upload one receipt photo to the user's Drive under a server-issued receipt id. Returns the Drive file id. */
export async function uploadReceiptPhoto(uri: string): Promise<string | null> {
  const issued = await post("/api/scan/manual");
  if (issued.status !== 200 || typeof issued.body.scanId !== "string") return null;
  const file = new File(uri);
  const bytes = await file.bytes();
  if (file.exists) file.delete();
  const res = await post(`/api/receipts/file?receiptId=${encodeURIComponent(issued.body.scanId)}`, {
    headers: { "Content-Type": "image/jpeg" }, body: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
  });
  return res.status === 200 && typeof res.body.fileId === "string" ? res.body.fileId : null;
}
