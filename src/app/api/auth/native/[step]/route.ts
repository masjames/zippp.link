import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { issueMobileSession } from "@/lib/auth/issue-mobile-session";
import { beginNativeOAuth, nativeOAuthDirectory, nativeProof, NATIVE_OAUTH_COOKIE, NATIVE_OAUTH_TTL, redeemNativeOAuth, startNativeOAuth } from "@/lib/auth/native-oauth";
import { createOAuthClient, buildConsentUrl, googleOAuthConfigured } from "@/lib/google/oauth";

export const runtime = "nodejs";

type Context = { params: Promise<{ step: string }> };
function reply(status: number, body: object) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

export async function GET(req: Request, context: Context) {
  const directory = nativeOAuthDirectory(req);
  const url = new URL(req.url);
  if (!directory || url.hostname !== "localhost" || (await context.params).step !== "start") return reply(404, { ok: false });
  const ticket = url.searchParams.get("ticket");
  if (!nativeProof(ticket)) return reply(400, { ok: false });
  if (!googleOAuthConfigured()) return reply(503, { ok: false });
  const state = `native-${randomBytes(24).toString("hex")}`;
  try {
    if (!await startNativeOAuth(directory, ticket, state)) return reply(410, { ok: false });
    const response = NextResponse.redirect(buildConsentUrl(createOAuthClient(), state), {
      headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
    const options = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: NATIVE_OAUTH_TTL };
    response.cookies.set("zippp_oauth_state", state, options);
    response.cookies.set(NATIVE_OAUTH_COOKIE, ticket, options);
    return response;
  } catch { return reply(503, { ok: false }); }
}

export async function POST(req: Request, context: Context) {
  const directory = nativeOAuthDirectory(req);
  const { step } = await context.params;
  if (!directory || !["begin", "redeem"].includes(step)) return reply(404, { ok: false });
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415, { ok: false });
  const input: unknown = await req.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input)) return reply(400, { ok: false });
  try {
    if (step === "begin") {
      if (!("challenge" in input) || !nativeProof(input.challenge) || Object.keys(input).length !== 1) return reply(400, { ok: false });
      const ticket = await beginNativeOAuth(directory, input.challenge);
      return reply(201, { ok: true, ticket });
    }
    if (!("ticket" in input) || !("verifier" in input) || !nativeProof(input.ticket) || !nativeProof(input.verifier) || Object.keys(input).length !== 2) {
      return reply(400, { ok: false });
    }
    const result = await redeemNativeOAuth(directory, input.ticket, input.verifier);
    if (result.kind === "pending") return reply(202, { ok: false });
    if (result.kind === "invalid") return reply(410, { ok: false });
    const session = await issueMobileSession({ ...result.grant, platform: "android", sendAlert: false });
    if (!session.ok) return reply(503, { ok: false });
    return reply(200, { ok: true, token: session.token, expires_at: session.expires_at, device: { id: session.device.id } });
  } catch { return reply(503, { ok: false }); }
}
