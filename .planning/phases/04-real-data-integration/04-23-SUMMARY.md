# Durable create-once guard for the ledger Sheet

Before: `/api/ledger/setup` create always used a file claim under `ZIPPP_DATA_DIR` (or `.data`). On a
deployment that disk is per instance and temporary, so two instances, or a restart, could create a
second workbook after a lost reply.

Now (`src/lib/google/create-claim.ts`):
- Upstash configured: atomic `SET key pending NX`; completion `SET key done:<id> XX`; release only
  before calling Google. Shared by every instance. Keys are hashed (`zippp:sheet-create:v1:<sha256>`),
  no user ids. No expiry: an uncertain create stays pending.
- Development and tests without Upstash: the existing private file claim.
- Deployed (`NODE_ENV=production` or `VERCEL`) without a durable store: no claim, create refused with
  `SHEET_CREATE_UNAVAILABLE` 503 (fail closed).
- Before claiming, create looks in the user's Drive: an owned `[zippp] <name>` that reads as a ledger is
  attached (resolves a create whose reply was lost, so the user is not stuck on "unconfirmed"); a
  same-named workbook that is not a ledger is refused with `SHEET_NAME_IN_USE` 409.
- Contract doc 7.17 updated.

## Evidence
- `src/lib/google/create-claim.test.ts`: one claim per user and title (case-insensitive) across
  instances, pending stays pending, completed returns the id, release before create frees it, keys hold
  no user ids; deployed without a store returns null.
- `src/app/api/ledger/setup/route.test.mjs` +1: lost reply attaches the existing workbook, taken name
  409, deployed without store 503, and no Google create in any of these.
- Root 188/188, root tsc clean, isolated `next build` passed (104 pages).

## Production still off
This removes a blocker; it does not enable anything. `ZIPPP_CONNECTED_LEDGER` stays unset in
production and production mobile stays disabled until the owner decides.
