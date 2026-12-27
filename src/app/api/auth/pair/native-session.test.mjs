import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { mock, test } from "node:test";

registerHooks({ resolve(specifier, context, next) {
  return next(["next/headers", "next/server"].includes(specifier) ? `${specifier}.js` : specifier, context);
} });
// Do not let this test use a developer's configured provider storage or signing input.
process.env.MOBILE_JWT_SECRET = "synthetic-native-route-test-signing-value";
mock.module("@/lib/billing/redis", { namedExports: {
  billingConfigured: () => false,
  command: () => assert.fail("external storage not allowed"),
  evalScript: () => assert.fail("external storage not allowed"),
} });
mock.module("@/lib/google/kv", { namedExports: { remoteTextStore: () => null } });
let webUser = null;
mock.module("@/lib/auth", { namedExports: {
  currentUser: async () => ({ signedIn: webUser !== null, userId: webUser, email: null }),
} });
mock.module("@/lib/telegram/alerts", { namedExports: {
  sendPairingAlert: () => Promise.resolve(),
} });
const { POST: generate } = await import("./generate/route.ts");
const { POST: claim } = await import("./claim/route.ts");
const { GET: me } = await import("../mobile/me/route.ts");
const { POST: logout } = await import("../logout/route.ts");

function request(route, { method = "POST", json, credential } = {}) {
  return new Request(`http://127.0.0.1${route}`, { method,
    ...(credential ? { headers: { Authorization: `Bearer ${credential}` } } : {}),
    ...(json ? { body: JSON.stringify(json) } : {}),
  });
}

test("development pairing routes bind claim, mobile me and revocation to the authenticated Web identity", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "zippp-native-auth-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  process.env.NODE_ENV = "development";
  process.env.ZIPPP_DATA_DIR = dir;
  delete process.env.MOBILE_API_ENABLED;
  assert.equal((await generate(request("/api/auth/pair/generate"))).status, 404);
  assert.equal((await claim(request("/api/auth/pair/claim"))).status, 404);
  assert.equal((await me(request("/api/auth/mobile/me", { method: "GET" }))).status, 404);
  process.env.MOBILE_API_ENABLED = "true";
  assert.equal((await generate(request("/api/auth/pair/generate"))).status, 401);
  assert.equal((await me(request("/api/auth/mobile/me", { method: "GET" }))).status, 401);
  webUser = "synthetic-web-owner";
  const generated = await generate(request("/api/auth/pair/generate"));
  assert.equal(generated.status, 200);
  const { code } = await generated.json();
  assert.equal(typeof code, "string");
  const body = { pairing_code: code, platform: "android", device_id: "synthetic-test-device" };
  const paired = await claim(request("/api/auth/pair/claim", { json: body }));
  assert.equal(paired.status, 200);
  const { token: credential } = await paired.json();
  assert.equal(typeof credential, "string");
  assert.equal((await claim(request("/api/auth/pair/claim", { json: body }))).status, 401);
  const checked = await me(request("/api/auth/mobile/me", { method: "GET", credential }));
  assert.equal(checked.status, 200);
  assert.equal((await checked.json()).device_id, body.device_id);
  assert.equal((await logout(request("/api/auth/logout", { credential }))).status, 200);
  const revoked = await me(request("/api/auth/mobile/me", { method: "GET", credential }));
  assert.equal(revoked.status, 401);
  assert.equal((await revoked.json()).code, "DEVICE_REVOKED");
});
