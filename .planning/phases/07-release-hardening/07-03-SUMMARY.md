---
phase: 07-release-hardening
plan: '03'
status: complete
completed: 2026-11-25
requirements-completed: [SHIP-01]
---

# 07-03: Connected Web release candidate

**A clean Expo Web export and Next production build now serve the same-origin connected app at `/rn`. The local browser reached the real signed-out gate and the simulated callback and setup path.**

## Implemented

- `npm run build:connected-web` forces a fresh connected Expo export into its own temporary directory, copies it to `public/rn`, then builds Next. It refuses an existing or symlinked destination and never reuses the Expo `dist`. Plain `npm run build`, existing redirects and the server ledger flag were not changed. Setup and smoke commands are in `apps/expo-compat/src/demo/README.md`.
- The connected build uses the Sheet loading message, not preview wording. The master EN/ID landing entry goes through `/app` to the connected gate. Existing billing invitation links were not changed.
- `spec/wording.txt` now describes real Sheet row access, Drive photo storage, short-lived cached data, manual receipt/statement review, unlink vs. sign-out vs. deletion, and the separate receipt-reading credits. Android and iOS are not advertised as available. English and Indonesian privacy, terms and pricing dates reflect the updates. No billing logic, prices or entitlements changed.

## Verified locally

| Check | Result |
|---|---|
| `npm run build:connected-web` | Exit 0, Expo static Web export (10 routes), Next production build (104/104 pages). No prior `public/rn`, Expo `dist` or `.next` in the source copy. Staged existing lockfile dependencies, not a new dependency install. Re-running with `public/rn` present was refused and `demo.html` remained byte-identical. |
| `ZIPPP_WEB_URL=http://127.0.0.1:4315/rn/demo node --experimental-transform-types --loader ./scripts/ts-loader.mjs apps/expo-compat/e2e/connected-gate.web.mjs` | Exit 0 against `next start`: `/rn`, `/rn/demo`, successful Expo script responses, `/app` and `/app/home` redirects, both master landing entries and bilingual privacy links. Actual flag-off ledger 404 and simulated 503 do not show demo data or call fixture routes. Mock 401 → Google click → `/rn/demo?auth=ok` → explicit create → welcome; no page errors. |
| Real signed-out browser with `ZIPPP_CONNECTED_LEDGER=1` on the separate credential-free loopback server | `/` → `/app` → `/rn/demo`; actual `/api/ledger` 401, connected Google sign-in button, no demo. No provider sign-in attempted. EN/ID terms and pricing disclosures also checked in Chromium. |
| `CI=1 npm test`; `CI=1 npm test --prefix apps/expo-compat` | 192/192 and 47/47. The synthetic Web callback test now asserts `/rn/demo`. |
| `./node_modules/.bin/tsc --noEmit --incremental false`; `npm run typecheck --prefix apps/expo-compat` | Both exit 0. Regenerated app copy (1,446 strings) matches the working copy byte for byte. |
| `git diff --check` | Clean. No Git writes. |

Build, tests and browsers used a stripped environment in a scratch copy with loopback-only network access. Initial cold Metro attempts exceeded the tool timeout; the detached cold build and the final command both completed. The existing Next middleware deprecation warning remains. Loopback servers were stopped. No deployment, credentials, real Google/Upstash requests, purchases or paid extraction.

## Provider preflight for 07-04

- **Owner reports Google OAuth and Upstash are already ready.** Do not start new setup. Before the live smoke, confirm the approved HTTPS Preview host has the matching `/api/auth/callback`, intended scope/grant and test-user access, isolated durable storage and encryption. Verify the link to the updated policy for the current Sheets, `drive.file` and email scopes. Existing readiness is not evidence that this candidate is deployed or that its provider callbacks pass.
- Reviewed [Google verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification) and [Google User Data Policy](https://developers.google.com/terms/api-services-user-data-policy): keep consent branding/domain, scope use and published data handling disclosures aligned. Review changed use with the owner under the existing OAuth approval; no resubmission assumed.
- Reviewed [Vercel terms](https://vercel.com/legal/terms), [Upstash pricing/limits](https://upstash.com/docs/redis/overall/pricing) and [Sheets quota](https://developers.google.com/workspace/sheets/api/limits). Vercel Hobby licensing is for personal or non-commercial use; confirm the actual host plan before a commercial rollout. Upstash documents a 500,000-command/month free plan; verify actual tier/caps and write-coordination headroom. Default Sheets limits are 300 reads and 300 writes per minute per project, and 60 of each per minute per user/project. Verify actual workload and failure behavior in 07-04; no plan changes or spending authorized.
- **Next release blockers:** prove distributed ledger mutation safety, account/workbook-scoped pending commands, and connected cache/statement-preview invalidation on unlink. In the current source, the Web pending key is shared, and `disconnectSheet` invalidates the legacy cache but not the connected snapshot and preview. 07-04 now calls for explicit tests/fixes before live Preview writes. Live Web beta and Android are unverified; production mobile stays off.
