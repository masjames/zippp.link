import { NextResponse } from "next/server";
import { resolveRequestUser } from "@/lib/auth/request-user";
import { disconnectSheet } from "@/lib/google/disconnect";

export const runtime = "nodejs";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Unlink the caller's Sheet from ZIPPP and drop cached reads. The Sheet, its
 * rows and Drive receipt files stay in the user's Google account unchanged.
 */
export async function POST(req: Request) {
  const { user, error } = await resolveRequestUser(req);
  if (!user) return reply({ ok: false, code: error === "SERVER_MISCONFIGURED" ? error : "UNAUTHORIZED" }, error === "SERVER_MISCONFIGURED" ? 503 : 401);
  try {
    const removed = await disconnectSheet(user.userId);
    return reply({ ok: true, disconnected: removed });
  } catch {
    return reply({ ok: false, code: "STORE_UNAVAILABLE" }, 503);
  }
}
