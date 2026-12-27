---
milestone: v4
audited: 2026-11-24
status: passed
scores:
  requirements: 14/14
  flows: 9/9
gaps:
  requirements: []
  integration: []
  flows: []
production_ready: false
---

# M4 milestone audit: Real data integration

**Passed: 14 of 14 requirements satisfied** (DATA-02 under the owner's personal-ledger scope decision). The one UI (18 screens, Android and Web)
reads and writes a ledger in the user's own Google Sheet and stores receipt photos in their Drive. This
was proven live on the dedicated test account, on Web and Android, on 2026-11-24 (04-20). Production
stays off: `ZIPPP_CONNECTED_LEDGER` is unset in production and production mobile is disabled.

The audit was done inline by Claude (pi rate-limited) from the summaries 04-01 to 04-23, the route and
client tests, and fresh gate runs. No independent checker, archive move, tag or Git write.

## Requirements

| Req | Status | Evidence |
|---|---|---|
| DATA-01 | Satisfied | 04-01 synthetic OAuth callback checks |
| DATA-02 | Satisfied (owner scope decision) | Per-user ledger satisfied: 04-13/04-16 idempotent command API (`_zippp_ops`, Idempotency-Key, revision check `LEDGER_CHANGED`, RAW writes, fail-closed parse), scoped legacy summary cache with TTL, invalidation and deletion on disconnect; 04-20 live create, RAW write (`=1+1 Lunch` stayed text), read-back after reload, Drive upload, disconnect on the test account; 04-21 photo retry reuses the Drive upload (device); 04-22 statement import and 04-23 create-once with user A vs user B isolation tests. **Gap:** the connected ledger is personal only (`spaceId: "personal"`); there is no Space-scoped ledger, and shared Space assets/goals are stored on the ZIPPP server (`space-store`), which may conflict with "no second authoritative ledger". **Owner decision 2026-11-24:** M4 accepts a personal-only Sheet ledger; shared Space assets are a separate, non-ledger feature to revisit later. Receipt approval after a live photo was not exercised live (synthetic only). |
| DATA-03 | Satisfied | 04-02 live localhost Web session |
| DATA-04 | Satisfied | 04-03 synthetic create and connect |
| DATA-05 | Satisfied | Web: 04-20 live create (201). Android: 04-24 live in-app create `[zippp] Android create` (201), read back (200), first account written (200), on the test account. iOS stays a separate M5 gate. 04-24 also fixed the browser return link that pointed at the deleted native-account screen. |
| DATA-06 | Satisfied | 04-04 same-title replay in the scratch runner; strengthened by 04-23 durable claim (Upstash SET NX across instances, fail closed when deployed without a store, lost reply attaches the existing workbook) |
| DATA-07 | Satisfied | 04-05 live disposable workbook |
| DATA-08 | Satisfied | 04-06 Brand v3 connected Web |
| DATA-09 | Satisfied | 04-07 reconnect preserves My spending |
| DATA-10 | Satisfied | 04-08 native pairing (synthetic) |
| DATA-11 | Satisfied | 04-09 native first workbook (synthetic) |
| DATA-12 | Satisfied | 04-20 live Android: code-free handoff (`native/begin` 201 → Chrome consent → `native/redeem` 200), the existing test Sheet offered and attached, data written from Web read back, no create |
| DATA-13 | Satisfied | 04-11 code-free sign-in (synthetic consent) |
| DATA-14 | Satisfied | Superseded implementation: the one-UI setup gate replaced the 04-12 native picker. 04-20 live Android listed only the owner's readable `[zippp]` ledger, required an explicit tap, saved only connection metadata; `ledger/setup` route test "lists only owned readable ledgers, attaches explicitly, never replaces" |

## Flows (all passing at audit time)
Web e2e (Expo Web, mocked network, real reducer where relevant): `preview-screens` (18 screens),
`connected-ledger`, `connected-gate`, `spaces`, `statement`, `topup`. Android (emulator-5554, Maestro):
`connected-one-ui` 30/30, `photo-retry`. Live (test account): Web and Android pass in 04-20.

## Fresh verification (2026-11-24)
Root `CI=1 npm test` 188/188, root `tsc` clean, isolated `next build` passed (104 pages).
Expo tests 45/45, typecheck and `tsc --noUnusedLocals` clean for `src/demo` and `src/ui`, Web export OK.

## Before any production enablement (owner decisions, not done in M4)
- **Sheets traffic:** every `GET /api/ledger` reads all tabs and every write rewrites all tabs (one
  batchGet, one revision read, one batchUpdate). No cache on this path. Fine for the test account;
  needs measuring against Sheets API per-user quotas and workbook growth (Transactions is unbounded;
  `_zippp_ops` keeps 500).
- **Google OAuth:** the app requests the full `spreadsheets` scope plus `drive.file`. Sensitive scopes
  need Google's app verification before broad use (M7 commercial/eligibility scope).
- **Durable stores:** create claims need Upstash configured (else create is refused); statement
  previews and ledger connection metadata use the configured remote stores.
- **Spaces vs Sheets:** shared Space assets stay on the ZIPPP server for now (owner decision); revisit before treating them as financial records.

## Tech debt and open items
- Spaces and connected statement import are verified on Web only (Android fixture lacks the endpoints).
- Live runs did not cover statement import, Spaces, or approving a receipt photo.
- The isolated live server stopped by itself twice during 04-20; cause unknown (the runner now records
  exit code and log tail).
- One orphan receipt JPEG remains in the test account's `[zippp] receipts` folder (pre-fix).
- `src/design/AccountSelect(.web).tsx` is unused.
- Emulator on this 4-core Mac is fragile (1 vCPU unless `-qemu -smp 3`, read-only boots redo
  first-boot work, first launch after a Metro restart can freeze); recipe in `.maestro/README.md`.

## Closing notes
1. DATA-05: closed by 04-24 (owner-approved live Android create).
2. DATA-02: decided 2026-11-24, personal-only Sheet ledger for M4.
