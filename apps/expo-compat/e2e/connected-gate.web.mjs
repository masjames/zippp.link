// Connected Expo Web gate. Run from the repo root:
//   node --experimental-transform-types --loader ./scripts/ts-loader.mjs apps/expo-compat/e2e/connected-gate.web.mjs
// Set ZIPPP_WEB_URL to the loopback Next /rn/demo URL for the packaged smoke (ledger flag off).
// Google sign-in and Sheet creation are simulated; the ledger stand-in uses the real reducer.
import assert from "node:assert/strict";
import { chromium } from "../../../node_modules/playwright/index.mjs";
const { mutateLedger, readLedger } = await import("../../../src/lib/ledger/connected.ts");
const { serializeWorkbook, emptyLedgerState, TABS } = await import("../../../src/lib/ledger/sheet-format.ts");
const url = new URL(process.env.ZIPPP_WEB_URL ?? "http://localhost:8096/demo");
assert.ok(url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname), "Use a loopback test server");
const packaged = url.pathname === "/rn/demo";
let signedIn = false, tabs = null, unavailable = true;
const creates = [];
const io = {
  async read() { return structuredClone(tabs); },
  async readRevision() { return Number(tabs.settings.find((r) => r[0] === "revision")?.[1] ?? 0); },
  async write(next, prev) { const c = structuredClone(next); for (const k of Object.keys(TABS)) while (c[k].length < (prev[k] ?? 0)) c[k].push(TABS[k].headers.map(() => "")); tabs = c; },
};
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
  const errors = [], expoScripts = [], fixtureRequests = [];
  const timeout = 30000;
  const at = (path) => new URL(path, url).href;
  const assertUnavailable = async () => {
    await page.getByRole("alert").filter({ hasText: "Your Google Sheet couldn’t load." }).waitFor({ timeout });
    assert.equal(await page.getByRole("button", { name: "Set up demo" }).count(), 0);
    assert.equal(await page.getByTestId("tab-home").count(), 0);
  };
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/local-finance")) fixtureRequests.push(request.url());
  });
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith("/rn/_expo/") && response.request().resourceType() === "script") expoScripts.push(response.status());
  });
  await page.route((target) => target.origin !== url.origin, (route) => route.abort());

  if (packaged) {
    const disabled = await page.request.get(at("/api/ledger"));
    assert.equal(disabled.status(), 404, "Keep the server's ledger flag off for this smoke");
    assert.deepEqual(await disabled.json(), { ok: false, code: "NOT_FOUND" });
    for (const path of ["/app", "/app/home"]) {
      const redirect = await page.request.get(at(path), { maxRedirects: 0 });
      assert.equal(redirect.status(), 307);
      assert.equal(at(redirect.headers().location), url.href);
    }
    for (const path of ["/rn", "/rn/demo"]) {
      assert.equal((await page.goto(at(path)))?.status(), 200);
      await page.waitForURL(url.href, { timeout });
      await assertUnavailable();
    }
    assert.ok(expoScripts.length > 0 && expoScripts.every((status) => status < 400), "Expo JS must load from /rn");
    for (const [path, lang, entry] of [["/", "en", "Get started"], ["/id", "id", "Mulai"]]) {
      assert.equal((await page.goto(at(path)))?.status(), 200);
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
      const openApp = page.getByRole("link", { name: entry, exact: true }).first();
      assert.equal(await openApp.getAttribute("href"), "/app");
      await openApp.click({ timeout });
      await page.waitForURL(url.href, { timeout });
      await assertUnavailable();
    }
    for (const [path, lang, row, deletion] of [
      ["/privacy", "en", "We read its rows", "Disconnect, sign out, or request deletion"],
      ["/id/privasi", "id", "Kami membaca barisnya", "Memutuskan sambungan, keluar, atau meminta penghapusan"],
    ]) {
      await page.context().clearCookies();
      assert.equal((await page.goto(at(path)))?.status(), 200);
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      await page.getByText(row, { exact: false }).waitFor({ timeout });
      await page.getByRole("heading", { name: deletion }).waitFor({ timeout });
      assert.equal(await page.getByRole("link", { name: "Google API Services User Data Policy" }).count(), 1);
    }
  }

  await page.route("**/api/auth/login**", async (route) => {
    const next = new URL(route.request().url()).searchParams.get("next");
    assert.equal(next, "/rn/demo");
    signedIn = true;
    const location = new URL(packaged ? at(next) : url.href);
    location.searchParams.set("auth", "ok");
    await route.fulfill({ status: 302, headers: { location: location.href } });
  });
  await page.route("**/api/ledger/setup", async (route) => {
    const r = route.request();
    if (!signedIn) return route.fulfill({ status: 401, json: { ok: false, code: "UNAUTHORIZED" } });
    if (r.method() === "GET") return route.fulfill({ json: { ok: true, connected: null, candidates: [] } });
    const body = JSON.parse(r.postData());
    creates.push(body);
    tabs = structuredClone(serializeWorkbook(emptyLedgerState(), 0, "", []));
    return route.fulfill({ status: 201, json: { ok: true, title: `[zippp] ${body.title}` } });
  });
  await page.route("**/api/ledger", async (route) => {
    const r = route.request();
    if (unavailable) return route.fulfill({ status: 503, json: { ok: false, code: "STORE_UNAVAILABLE" } });
    if (!signedIn) return route.fulfill({ status: 401, json: { ok: false, code: "UNAUTHORIZED" } });
    if (!tabs) return route.fulfill({ status: 404, json: { ok: false, code: "NO_LEDGER" } });
    try {
      const snap = r.method() === "GET" ? await readLedger(io) : await mutateLedger(io, "user-a", r.headers()["idempotency-key"], JSON.parse(r.postData()));
      await route.fulfill({ json: { ...snap, identity: "connected", spaceId: "personal" } });
    } catch (e) { await route.fulfill({ status: e.status ?? 500, json: { code: e.message } }); }
  });
  await page.goto(url.href, { waitUntil: "load", timeout: 180000 });
  await assertUnavailable();
  unavailable = false;
  await page.getByRole("button", { name: "Refresh from my Sheet" }).click({ timeout });
  await page.getByRole("button", { name: "Sign in with Google" }).click({ timeout });
  await page.waitForURL((current) => current.origin === url.origin && current.pathname === url.pathname && current.searchParams.get("auth") === "ok", { timeout });
  await page.getByRole("button", { name: "Create my Sheet" }).waitFor({ timeout });
  assert.equal(await page.getByLabel("Sheet name").inputValue(), "My money");
  await page.getByRole("button", { name: "Create my Sheet" }).click();
  await page.getByRole("button", { name: "Set up my money" }).waitFor({ timeout });
  assert.deepEqual(creates, [{ action: "create", title: "My money" }]);
  assert.deepEqual(fixtureRequests, []);
  assert.deepEqual(errors, []);
  console.log(`${packaged ? "Packaged Web" : "Expo Web"} gate passed: unavailable, sign-in, return and Sheet setup (mocked providers).`);
} finally {
  await browser.close();
}
