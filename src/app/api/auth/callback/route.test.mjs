import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { mock, test } from "node:test";
import { resolveGoogleUser } from "../../../../lib/google/oauth.ts";

// Next's bundler resolves these CJS entry points without the file extension.
registerHooks({ resolve(specifier, context, next) {
  return next(["next/headers", "next/server"].includes(specifier) ? `${specifier}.js` : specifier, context);
} });

const grant = { access_token: "synthetic-access", refresh_token: "synthetic-refresh", expiry_date: 42 };
const callback = "http://localhost:3000/api/auth/callback";
let scenario;
mock.module("next/headers.js", { namedExports: {
  cookies: async () => ({ get: (name) => ({ value: scenario.cookies[name] }) }),
} });
mock.module("@/lib/google/oauth", { namedExports: {
  googleOAuthConfigured: () => scenario.configured,
  resolveGoogleUser,
  createOAuthClient: () => ({
    async getToken(code) {
      scenario.events.push(["exchange", code]);
      if (scenario.exchangeError) throw scenario.exchangeError;
      return { tokens: scenario.grant };
    },
    setCredentials(tokens) { assert.equal(tokens, scenario.grant); },
    async getTokenInfo(access) {
      assert.equal(access, grant.access_token);
      scenario.events.push(["verify"]);
      return scenario.profile;
    },
  }),
} });
mock.module("@/lib/google/token-store", { namedExports: {
  async saveTokens(record) {
    scenario.events.push(["save", record]);
    if (scenario.storeError) throw scenario.storeError;
  },
} });
mock.module("@/lib/google/session", { namedExports: {
  applySession: (id) => scenario.events.push(["session", id]),
} });
mock.module("@/lib/billing/config", { namedExports: { isAdmin: () => false } });
mock.module("@/lib/google/donation-token", { namedExports: { saveDonationRefreshToken: () => assert.fail("unexpected donation write") } });
mock.module("@/lib/billing/invites", { namedExports: { claimInvite: () => assert.fail("unexpected invite claim") } });
const { GET } = await import("./route.ts");

function setup(overrides = {}) {
  scenario = {
    configured: true,
    cookies: { zippp_oauth_state: "synthetic-state", zippp_oauth_next: "/rn/demo", ...overrides.cookies },
    grant,
    profile: { sub: "subject-a", email: "same@example.test" },
    events: [],
    ...overrides,
  };
}

async function run(query = "?code=sample-code&state=synthetic-state") {
  const response = await GET(new Request(callback + query));
  assert.equal(response.status, 307);
  assert.match(response.headers.get("set-cookie"), /zippp_oauth_state=;.*Max-Age=0/i);
  const location = new URL(response.headers.get("location"));
  assert.equal(location.origin, "http://localhost:3000");
  return location;
}

test("binds the browser session and saved grant to the verified subject even when emails match", async () => {
  for (const sub of ["subject-a", "subject-b"]) {
    setup({ profile: { sub, email: "same@example.test" } });
    const location = await run("?code=sample-code&state=synthetic-state&user=untrusted");
    assert.equal(location.pathname, "/rn/demo");
    assert.equal(location.searchParams.get("auth"), "ok");
    assert.deepEqual(scenario.events, [["exchange", "sample-code"], ["verify"], ["save", {
      google_user_id: sub, email: "same@example.test", refresh_token: grant.refresh_token,
      access_token: grant.access_token, expiry_date: 42,
    }], ["session", sub]]);
  }
});

test("falls back to the local app for an unsafe saved return path", async () => {
  setup({ cookies: { zippp_oauth_state: "synthetic-state", zippp_oauth_next: "https://untrusted.example.test/" } });
  assert.equal((await run()).pathname, "/app");
});

for (const [label, query, overrides, reason] of [
  ["unconfigured client", undefined, { configured: false }, "missing_google_oauth_env"],
  ["missing authorization code", "?state=synthetic-state", {}, "missing_code_or_state"],
  ["missing state cookie", undefined, { cookies: {} }, "invalid_state"],
  ["mismatched state", "?code=sample-code&state=other", {}, "invalid_state"],
  ["denied consent", "?error=access_denied", {}, "access_denied"],
  ["no refresh grant", undefined, { grant: { access_token: grant.access_token } }, "no_refresh_token"],
  ["no access grant", undefined, { grant: { refresh_token: grant.refresh_token } }, "no_access_token"],
  ["missing verified subject", undefined, { profile: { email: "same@example.test" } }, "token_exchange_failed"],
]) {
  test(`${label} fails without storing a grant or applying a session`, async (t) => {
    t.mock.method(console, "error", () => {});
    setup(overrides);
    const location = await run(query);
    assert.equal(location.searchParams.get("auth"), "error");
    assert.equal(location.searchParams.get("reason"), reason);
    if (!["no_refresh_token", "no_access_token", "token_exchange_failed"].includes(reason)) {
      assert.deepEqual(scenario.events, []);
    }
    assert.ok(scenario.events.every(([kind]) => kind !== "save" && kind !== "session"));
  });
}

test("provider/storage exceptions never expose upstream details or yield a session", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  for (const field of ["exchangeError", "storeError"]) {
    setup({ [field]: new Error("synthetic-sensitive-provider-detail") });
    const location = await run();
    assert.equal(location.searchParams.get("reason"), "token_exchange_failed");
    assert.ok(!location.href.includes("synthetic-sensitive-provider-detail"));
    assert.ok(scenario.events.every(([kind]) => kind !== "session"));
  }
  assert.equal(log.mock.callCount(), 2);
  assert.ok(log.mock.calls.every(({ arguments: args }) => args.length === 1 && args[0] === "OAuth callback failed"));
});
