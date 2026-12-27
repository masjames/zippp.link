import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/billing/config";
import {
  createOAuthClient,
  googleOAuthConfigured,
  resolveGoogleUser,
} from "@/lib/google/oauth";
import { applySession } from "@/lib/google/session";
import { saveTokens } from "@/lib/google/token-store";
import { saveDonationRefreshToken } from "@/lib/google/donation-token";
import { claimInvite } from "@/lib/billing/invites";
import { safeNextPath } from "@/lib/auth/safe-next";
import { canFinishNativeOAuth, finishNativeOAuth, nativeOAuthDirectory, nativeProof, NATIVE_OAUTH_COOKIE } from "@/lib/auth/native-oauth";
import { loadWording } from "@/lib/content";
import { makeT } from "@/lib/t";

export const runtime = "nodejs";

const STATE_COOKIE = "zippp_oauth_state";

function redirectHome(
  req: Request,
  auth: "ok" | "error",
  reason?: string,
  path = "/app"
): NextResponse {
  const url = new URL(path, req.url);
  url.searchParams.set("auth", auth);
  if (reason) url.searchParams.set("reason", reason);
  const res = NextResponse.redirect(url);
  res.cookies.set(STATE_COOKIE, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
  return res;
}

function nativeReturn(req: Request): NextResponse {
  const lang = req.headers.get("accept-language")?.toLowerCase().startsWith("id") ? "id" : "en";
  const t = makeT(loadWording(), lang);
  const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const label = escape(t("app.native.oauthReturn"));
  const response = new NextResponse(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${label}</title><main><h1>${label}</h1><p>${escape(t("app.native.oauthReturnHelp"))}</p><a href="zippp-expo-compat:///demo">${label}</a></main></html>`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'" },
  });
  for (const name of [STATE_COOKIE, NATIVE_OAUTH_COOKIE]) response.cookies.set(name, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}

export async function GET(req: Request) {
  if (!googleOAuthConfigured()) {
    return redirectHome(req, "error", "missing_google_oauth_env");
  }

  const incoming = new URL(req.url);
  const err = incoming.searchParams.get("error");
  if (err) {
    return redirectHome(req, "error", err);
  }

  const code = incoming.searchParams.get("code");
  const state = incoming.searchParams.get("state");
  if (!code || !state) {
    return redirectHome(req, "error", "missing_code_or_state");
  }

  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  if (!expected || expected !== state) {
    return redirectHome(req, "error", "invalid_state");
  }

  const native = state.startsWith("native-");
  const directory = native ? nativeOAuthDirectory(req) : null;
  const nativeTicket = native ? jar.get(NATIVE_OAUTH_COOKIE)?.value : null;
  try {
    if (native && (!directory || !nativeProof(nativeTicket) || !await canFinishNativeOAuth(directory, nativeTicket, state))) {
      return redirectHome(req, "error", "invalid_state");
    }
    const client = createOAuthClient();
    const { tokens } = await client.getToken(code);
    if (!tokens.refresh_token) {
      return redirectHome(req, "error", "no_refresh_token");
    }
    if (!tokens.access_token) {
      return redirectHome(req, "error", "no_access_token");
    }

    client.setCredentials(tokens);
    const user = await resolveGoogleUser(client, tokens.access_token);

    await saveTokens({
      google_user_id: user.id,
      email: user.email,
      refresh_token: tokens.refresh_token,
      access_token: tokens.access_token,
      expiry_date: tokens.expiry_date ?? null,
    });

    if (native && directory && nativeTicket) {
      if (!await finishNativeOAuth(directory, nativeTicket, state, { userId: user.id, email: user.email })) {
        return redirectHome(req, "error", "invalid_state");
      }
      return nativeReturn(req);
    }

    // Keep a copy for donation uploads: the session token is deleted on logout.
    if (isAdmin(user.email) && tokens.refresh_token) {
      await saveDonationRefreshToken(tokens.refresh_token);
    }

    // Exclusive invitation captured from ?invite= before sign-in.
    const inviteCode = jar.get("zippp_invite")?.value;
    if (inviteCode) {
      try {
        await claimInvite(inviteCode, user.id, user.email);
      } catch {
        /* billing may be unconfigured; never block sign-in */
      }
    }

    // Bind this browser to the user so tokens/workspace/billing are per-user.
    // Admins land straight on the admin panel.
    const next = safeNextPath(jar.get("zippp_oauth_next")?.value, req.url);
    const dest =
      next ?? (isAdmin(user.email) ? "/admin" : "/app");
    const response = redirectHome(req, "ok", undefined, dest);
    response.cookies.set("zippp_oauth_next", "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
    applySession(user.id, response);
    return response;
  } catch {
    // Provider and storage errors can contain request or credential details.
    console.error("OAuth callback failed");
    return redirectHome(req, "error", "token_exchange_failed");
  }
}
