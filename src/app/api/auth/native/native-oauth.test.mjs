import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { mock, test } from "node:test";

registerHooks({ resolve(specifier, context, next) {
  return next(["next/headers", "next/server"].includes(specifier) ? `${specifier}.js` : specifier, context);
} });
let browser = {};
let events = [];
mock.module("next/headers.js", { namedExports: { cookies: async () => ({ get: name => ({ value: browser[name] }) }) } });
mock.module("@/lib/google/oauth", { namedExports: {
  googleOAuthConfigured: () => true,
  buildConsentUrl: (_client, state) => `https://accounts.example.test/?state=${state}`,
  createOAuthClient: () => ({ getToken: async () => { events.push("exchange"); return { tokens: { access_token: "synthetic-a", refresh_token: "synthetic-r" } }; }, setCredentials() {} }),
  resolveGoogleUser: async () => ({ id: "verified-test-subject", email: null }),
} });
mock.module("@/lib/google/token-store", { namedExports: { saveTokens: async data => events.push(["save", data.google_user_id]) } });
mock.module("@/lib/google/session", { namedExports: { applySession: () => assert.fail("native flow must not mint a Web cookie") } });
mock.module("@/lib/billing/config", { namedExports: { isAdmin: () => assert.fail("native login must not use admin decisions") } });
mock.module("@/lib/google/donation-token", { namedExports: { saveDonationRefreshToken: () => assert.fail("unexpected donation write") } });
mock.module("@/lib/billing/invites", { namedExports: { claimInvite: () => assert.fail("unexpected invite claim") } });
mock.module("@/lib/auth/issue-mobile-session", { namedExports: {
  async issueMobileSession(data) {
    events.push(["issue", data]);
    return { ok: true, token: "synthetic-device", expires_at: 1000, device: { id: "synthetic-device-id" }, user: { credits: 99 } };
  },
} });
const { GET, POST } = await import("./[step]/route.ts");
const { GET: callback } = await import("../callback/route.ts");
const verifier = "b".repeat(64);
const challenge = createHash("sha256").update(verifier).digest("hex");

async function setup(t) {
  const directory = await mkdtemp(path.join(tmpdir(), "zippp-native-oauth-test-"));
  const flags = { NODE_ENV: "development", MOBILE_API_ENABLED: "true", ZIPPP_LOCAL_NATIVE_OAUTH: "1", ZIPPP_DATA_DIR: directory, VERCEL: undefined };
  for (const [name, value] of Object.entries(flags)) {
    const previous = process.env[name];
    t.after(() => { if (previous === undefined) delete process.env[name]; else process.env[name] = previous; });
    if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
  t.after(() => rm(directory, { force: true, recursive: true }));
  browser = {}; events = [];
}
const context = step => ({ params: Promise.resolve({ step }) });
function post(step, body, host = "127.0.0.1:4320") {
  return POST(new Request(`http://${host}/api/auth/native/${step}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), context(step));
}
async function begin() {
  const result = await post("begin", { challenge });
  assert.equal(result.status, 201);
  return (await result.json()).ticket;
}
const start = ticket => GET(new Request(`http://localhost:3000/api/auth/native/start?ticket=${ticket}`), context("start"));
async function browserStart(ticket) {
  const response = await start(ticket);
  assert.equal(response.status, 307);
  for (const cookie of response.headers.getSetCookie()) {
    const [name, value] = cookie.split(";")[0].split("=");
    assert.match(cookie, /HttpOnly/i);
    browser[name] = value;
  }
  return new URL(response.headers.get("location")).searchParams.get("state");
}
const complete = state => callback(new Request(`http://localhost:3000/api/auth/callback?state=${state}&code=synthetic-provider-code`));

test("native OAuth is off outside the explicit loopback development gate", async t => {
  await setup(t);
  assert.equal((await post("begin", { challenge }, "example.test")).status, 404);
  const form = new Request("http://localhost:3000/api/auth/native/begin", { method: "POST", body: "challenge=untrusted" });
  assert.equal((await POST(form, context("begin"))).status, 415);
  delete process.env.ZIPPP_LOCAL_NATIVE_OAUTH;
  assert.equal((await post("begin", { challenge })).status, 404);
  process.env.ZIPPP_LOCAL_NATIVE_OAUTH = "1";
  process.env.NODE_ENV = "production";
  assert.equal((await post("begin", { challenge })).status, 404);
  assert.deepEqual(events, []);
});

test("requires original browser state and ticket; invalid callbacks never exchange a grant", async t => {
  await setup(t);
  const ticket = await begin();
  const state = await browserStart(ticket);
  assert.equal((await start(ticket)).status, 410);
  assert.equal((await complete(`${state}bad`)).status, 307);
  delete browser.zippp_native_oauth;
  assert.equal((await complete(state)).status, 307);
  assert.deepEqual(events, []);
});

test("browser callback saves the verified subject, returns without a credential and redeems exactly once", async t => {
  await setup(t);
  const ticket = await begin();
  assert.equal((await post("redeem", { ticket, verifier })).status, 202);
  const state = await browserStart(ticket);
  browser.zippp_invite = "synthetic-invite-not-for-native";
  const returned = await complete(state);
  assert.equal(returned.status, 200);
  assert.equal(returned.headers.get("Cache-Control"), "no-store");
  const html = await returned.text();
  assert.match(html, /href="zippp-expo-compat:\/\/\/demo"/);
  assert.ok(![ticket, verifier, "synthetic-provider-code", "synthetic-a"].some(value => html.includes(value)));
  assert.equal((await post("redeem", { ticket, verifier: "c".repeat(64) })).status, 410);
  const responses = await Promise.all([post("redeem", { ticket, verifier }), post("redeem", { ticket, verifier })]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 410]);
  const redeemed = await responses.find(r => r.status === 200).json();
  assert.deepEqual(Object.keys(redeemed).sort(), ["device", "expires_at", "ok", "token"]);
  assert.deepEqual(events, ["exchange", ["save", "verified-test-subject"], ["issue", {
    userId: "verified-test-subject", email: null, platform: "android", sendAlert: false,
  }]]);
});

test("expired requests cannot start or redeem", async t => {
  await setup(t);
  const date = t.mock.method(Date, "now", () => 1000);
  const ticket = await begin();
  date.mock.mockImplementation(() => 601001);
  assert.equal((await start(ticket)).status, 410);
  assert.equal((await post("redeem", { ticket, verifier })).status, 410);
  assert.deepEqual(events, []);
});
