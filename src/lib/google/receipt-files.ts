
/**
 * Receipt photos live in the user's own Drive, in a folder ZIPPP created
 * (drive.file scope: ZIPPP only sees files it made). ZIPPP stores no copy.
 * Each file carries its Receipt ID in appProperties, so uploads are
 * idempotent and the append route can verify a file belongs to that receipt.
 */

const DRIVE = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";
export const RECEIPT_FOLDER_NAME = "[zippp] receipts";
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
const FOLDER_MIME = "application/vnd.google-apps.folder";
const RID = "zipppReceiptId";
const KIND = "zipppKind";

export type ReceiptFile = { fileId: string; webViewLink: string };
type DriveFile = { id?: string; webViewLink?: string; appProperties?: Record<string, string>; ownedByMe?: boolean; trashed?: boolean };
export type GoogleFetch = <T>(url: string, init?: RequestInit & { userId?: string }) => Promise<T>;

/** Lazy so tests can inject a fake without loading the auth stack. */
async function resolve(fetcher?: GoogleFetch): Promise<GoogleFetch> {
  return fetcher ?? (await import("./sheets")).googleUserFetch;
}

const q = (value: string) => value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

async function list(fetcher: GoogleFetch, userId: string, query: string): Promise<DriveFile[]> {
  const params = new URLSearchParams({ q: query, fields: "files(id,webViewLink,appProperties,ownedByMe)", spaces: "drive", pageSize: "10" });
  const data = await fetcher<{ files?: DriveFile[] }>(`${DRIVE}/files?${params}`, { userId, cache: "no-store" });
  return (data.files ?? []).filter((f) => f.id && f.ownedByMe !== false);
}

async function receiptFolder(fetcher: GoogleFetch, userId: string): Promise<string> {
  const found = await list(fetcher, userId,
    `mimeType='${FOLDER_MIME}' and appProperties has { key='${KIND}' and value='receipts' } and trashed=false`);
  if (found[0]?.id) return found[0].id;
  const created = await fetcher<DriveFile>(`${DRIVE}/files?fields=id`, {
    method: "POST", userId,
    body: JSON.stringify({ name: RECEIPT_FOLDER_NAME, mimeType: FOLDER_MIME, appProperties: { [KIND]: "receipts" } }),
  });
  if (!created.id) throw new Error("Drive folder was not created.");
  return created.id;
}

export async function findReceiptFile(userId: string, receiptId: string, given?: GoogleFetch): Promise<ReceiptFile | null> {
  const fetcher = await resolve(given);
  const hit = (await list(fetcher, userId,
    `appProperties has { key='${RID}' and value='${q(receiptId)}' } and trashed=false`))[0];
  return hit?.id && hit.webViewLink ? { fileId: hit.id, webViewLink: hit.webViewLink } : null;
}

/** Upload once per Receipt ID; a retry returns the existing file. */
export async function uploadReceiptFile(
  userId: string, receiptId: string, bytes: Uint8Array, given?: GoogleFetch,
): Promise<ReceiptFile> {
  const fetcher = await resolve(given);
  if (!isJpeg(bytes) || bytes.length > RECEIPT_MAX_BYTES) throw new Error("Invalid receipt image.");
  const existing = await findReceiptFile(userId, receiptId, fetcher);
  if (existing) return existing;
  const folder = await receiptFolder(fetcher, userId);
  const boundary = `zippp${Date.now().toString(36)}`;
  const meta = JSON.stringify({ name: `receipt-${receiptId}.jpg`, parents: [folder], mimeType: "image/jpeg", appProperties: { [RID]: receiptId, [KIND]: "receipt" } });
  const head = new TextEncoder().encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: image/jpeg\r\n\r\n`);
  const tail = new TextEncoder().encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(head.length + bytes.length + tail.length);
  body.set(head, 0); body.set(bytes, head.length); body.set(tail, head.length + bytes.length);
  const file = await fetcher<DriveFile>(`${UPLOAD}/files?uploadType=multipart&fields=id,webViewLink`, {
    method: "POST", userId, body, headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
  });
  if (!file.id || !file.webViewLink) throw new Error("Drive upload was not confirmed.");
  return { fileId: file.id, webViewLink: file.webViewLink };
}

/** Confirm a file id is this user's receipt file for this Receipt ID before linking it in the Sheet. */
export async function verifyReceiptFile(
  userId: string, receiptId: string, fileId: string, given?: GoogleFetch,
): Promise<ReceiptFile | null> {
  const fetcher = await resolve(given);
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(fileId)) return null;
  const file = await fetcher<DriveFile>(`${DRIVE}/files/${encodeURIComponent(fileId)}?fields=id,webViewLink,appProperties,ownedByMe,trashed`, { userId, cache: "no-store" });
  if (file.id !== fileId || file.ownedByMe === false || file.trashed || file.appProperties?.[RID] !== receiptId || !file.webViewLink) return null;
  return { fileId, webViewLink: file.webViewLink };
}
