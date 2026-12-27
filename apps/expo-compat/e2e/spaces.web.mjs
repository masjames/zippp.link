// Shared Spaces in the one UI on Expo Web (EXPO_PUBLIC_ZIPPP_CONNECTED=1, port 8096). Run from the repo root:
//   node --experimental-transform-types --loader ./scripts/ts-loader.mjs apps/expo-compat/e2e/spaces.web.mjs
// The ledger uses the real reducer over an in-memory Sheet; /api/spaces is a stateful in-memory stand-in. No Google calls.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "../../../node_modules/playwright/index.mjs";
const { mutateLedger, readLedger } = await import("../../../src/lib/ledger/connected.ts");
const { serializeWorkbook, emptyLedgerState, TABS } = await import("../../../src/lib/ledger/sheet-format.ts");

const wording = readFileSync(new URL("../../../spec/wording.txt", import.meta.url), "utf8");
const w = (key) => { const m = wording.match(new RegExp(`^## ${key.replaceAll(".", "\\.")}\\.en\\n(.*)$`, "m")); assert.ok(m, key); return m[1]; };

let tabs = structuredClone(serializeWorkbook(emptyLedgerState(), 0, "", []));
const io = {
  async read() { return structuredClone(tabs); },
  async readRevision() { return Number(tabs.settings.find((r) => r[0] === "revision")?.[1] ?? 0); },
  async write(next, prev) { const c = structuredClone(next); for (const k of Object.keys(TABS)) while (c[k].length < (prev[k] ?? 0)) c[k].push(TABS[k].headers.map(() => "")); tabs = c; },
};
await mutateLedger(io, "user-a", "setup-0001", { type: "onboarding.complete", input: { name: "BCA", kind: "bank", balance: 500000 } });

// In-memory Spaces for user-a. "Holiday" belongs to user-b and has a pending invite for user-a.
const me = "user-a";
const spaces = new Map([["sp-holiday", { id: "sp-holiday", display_name: "Holiday", owner: "user-b", members: [{ user_id: "user-b", email: "b@example.test", role: "owner", joined_at: 1 }], items: [] }]]);
const invites = new Map([["JOIN1", "sp-holiday"]]);
let nextId = 1;
const summary = (s) => ({ id: s.id, display_name: s.display_name, role: s.owner === me ? "owner" : "member", member_count: s.members.length });
const calls = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.route("**/api/ledger", async (route) => {
  const r = route.request();
  try {
    const snap = r.method() === "GET" ? await readLedger(io) : await mutateLedger(io, me, r.headers()["idempotency-key"], JSON.parse(r.postData()));
    await route.fulfill({ json: { ...snap, identity: "connected", spaceId: "personal" } });
  } catch (e) { await route.fulfill({ status: e.status ?? 500, json: { code: e.message } }); }
});
await page.route(/\/api\/spaces/, async (route) => {
  const r = route.request();
  const url = new URL(r.url());
  const body = r.postData() ? JSON.parse(r.postData()) : {};
  const parts = url.pathname.split("/").slice(3); // after /api/spaces
  calls.push(`${r.method()} /${parts.join("/")}`);
  const mine = [...spaces.values()].filter((s) => s.members.some((m) => m.user_id === me));
  if (parts[0] === "join") {
    const id = invites.get(url.searchParams.get("code") ?? body.code);
    if (!id) return route.fulfill({ status: 404, json: { ok: false, code: "INVALID_INVITE" } });
    const s = spaces.get(id);
    if (r.method() === "POST") { s.members.push({ user_id: me, email: "a@example.test", role: "member", joined_at: 2 }); invites.delete(body.code); }
    return route.fulfill({ json: { ok: true, space: { id: s.id, display_name: s.display_name } } });
  }
  if (!parts.length) {
    if (r.method() === "POST") {
      const s = { id: `sp-${nextId++}`, display_name: body.display_name, owner: me, members: [{ user_id: me, email: "a@example.test", role: "owner", joined_at: 3 }], items: [] };
      spaces.set(s.id, s);
      return route.fulfill({ json: { ok: true, space: summary(s) } });
    }
    return route.fulfill({ json: { ok: true, spaces: mine.map(summary) } });
  }
  const s = spaces.get(parts[0]);
  if (!s || !s.members.some((m) => m.user_id === me)) return route.fulfill({ status: 403, json: { ok: false, code: "FORBIDDEN" } });
  if (parts[1] === "assets") {
    if (r.method() === "POST") s.items.push({ id: `it-${nextId++}`, kind: body.kind, name: body.name, amount: body.amount, progress: body.progress ?? null, note: body.note });
    return route.fulfill({ json: { ok: true, items: s.items } });
  }
  if (parts[1] === "invite") { invites.set("NEW2", s.id); return route.fulfill({ json: { ok: true, path: "/join?code=NEW2", emailed: false } }); }
  return route.fulfill({ json: { ok: true, space: { id: s.id, display_name: s.display_name, owner_user_id: s.owner, viewer_user_id: me, role: s.owner === me ? "owner" : "member", members: s.members } } });
});

const base = process.env.ZIPPP_WEB_URL ?? "http://localhost:8096/demo";
await page.goto(base, { waitUntil: "load", timeout: 180000 });
await page.getByRole("button", { name: "Record expense" }).waitFor({ timeout: 180000 });

// Settings → Space: create one, add a shared asset, invite someone.
await page.getByTestId("header-settings").click();
await page.getByRole("button", { name: w("app.space.title"), exact: true }).click();
await page.getByText(w("app.space.subtitle")).waitFor();
await page.getByLabel(w("app.space.create.name"), { exact: true }).fill("Family");
await page.getByRole("button", { name: w("app.space.create.button") }).click();
await page.getByText(`Family · ${w("app.space.role.owner")}`).waitFor();
await page.getByText(`a@example.test (${w("app.space.members.you")})`).waitFor();
await page.getByLabel(w("app.space.items.name"), { exact: true }).fill("Family car");
await page.getByLabel(w("app.space.items.amount"), { exact: true }).fill("100000000");
await page.getByRole("button", { name: w("app.space.items.add") }).click();
await page.getByText("Family car").waitFor();
await page.getByLabel(w("app.space.invite.emailLabel"), { exact: true }).fill("partner@example.test");
await page.getByRole("button", { name: w("app.space.invite.button") }).click();
await page.getByText(w("app.space.invite.shareOnly")).waitFor();
const link = await page.getByText(/\/rn\/join\?code=NEW2/).innerText();
assert.match(link, /\/rn\/join\?code=NEW2$/);
await page.screenshot({ path: "/tmp/zippp-e2e-spaces.png" });

// An invite link opens the join screen; joining adds Holiday to the list.
await page.goto(`${base}?join=JOIN1`, { waitUntil: "load" });
await page.getByText(w("app.space.join.invited").replace("{name}", "Holiday")).waitFor({ timeout: 60000 });
await page.getByRole("button", { name: w("app.space.join.button") }).click();
await page.getByText(w("app.space.join.success").replace("{name}", "Holiday")).waitFor();
await page.getByRole("button", { name: w("app.space.join.open") }).click();
await page.getByRole("button", { name: "Holiday" }).waitFor();
await page.getByRole("button", { name: "Family" }).waitFor();
assert.ok(spaces.get("sp-holiday").members.some((m) => m.user_id === me));

console.log("calls:", calls.join(" | "));
console.log("errors:", JSON.stringify(errors));
assert.deepEqual(errors, []);
await browser.close();
console.log("spaces flow ok");
