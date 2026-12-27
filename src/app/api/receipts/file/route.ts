import { NextResponse } from "next/server";
import { resolveRequestUser } from "@/lib/auth/request-user";
import { hasScanOwner } from "@/lib/mobile/scan-store";
import { SheetsAuthError } from "@/lib/google/sheets";
import { isJpeg, RECEIPT_MAX_BYTES, uploadReceiptFile } from "@/lib/google/receipt-files";

export const runtime = "nodejs";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail = (code: string, status: number) =>
  NextResponse.json({ ok: false, code }, { status, headers: { "Cache-Control": "no-store" } });

/** Store a receipt photo in the signed-in user's own Drive. Body: raw JPEG. */
export async function POST(req: Request) {
  const { user, error } = await resolveRequestUser(req);
  if (!user) return fail(error === "SERVER_MISCONFIGURED" ? error : "UNAUTHORIZED", error === "SERVER_MISCONFIGURED" ? 503 : 401);
  const receiptId = new URL(req.url).searchParams.get("receiptId") ?? "";
  if (!UUID_RE.test(receiptId)) return fail("RECEIPT_ID_INVALID", 400);
  if (user.source === "mobile" && !(await hasScanOwner(user.userId, receiptId))) return fail("SCAN_NOT_ISSUED", 400);
  if ((req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() !== "image/jpeg") return fail("UNSUPPORTED_MEDIA", 415);
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > RECEIPT_MAX_BYTES) return fail("TOO_LARGE", 413);
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > RECEIPT_MAX_BYTES) return fail("TOO_LARGE", 413);
  if (!isJpeg(bytes)) return fail("UNSUPPORTED_MEDIA", 415);
  try {
    const file = await uploadReceiptFile(user.userId, receiptId, bytes);
    return NextResponse.json({ ok: true, fileId: file.fileId }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof SheetsAuthError) return fail("GOOGLE_RECONSENT", 401);
    return fail("UPLOAD_UNCONFIRMED", 503);
  }
}
