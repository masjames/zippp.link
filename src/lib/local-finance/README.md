# Synthetic local finance adapter

Run from the repository root:

```sh
npm run local:api
npm run android:local --prefix apps/expo-compat
```

Start the existing Android emulator before the second command. The Expo preflight reverses port 4318 through adb and checks that the API is available. Metro uses localhost:8081. The server binds only 127.0.0.1:4318 and loads no dotenv, Next startup code, Google, billing, extraction or messaging adapters.

The Next-compatible handler also has dev-gated `/api/local-finance` and `/api/local-finance/session` route adapters. The isolated Node launcher hosts that same implementation without starting unrelated Next APIs. Existing dummy-preview mode still denies writes; it is not repurposed as authentication. This local contract uses Expo's existing demo domain operations. It does not claim compatibility with the production line-item Receipt API or real OAuth.

## Ownership and security

Only synthetic test data belongs here. SQLite `.data/local-finance/fixtures.sqlite` is ignored, development-only and never a production source of truth. Construction and request handling reject non-development mode, Vercel and CI. User financial data must eventually use their own Sheets/Drive adapters, independently verified under M4.

Two explicitly fake login identities (`test-a`, `test-b`) map to separate Spaces. A loopback-only session request issues an ephemeral token; clients never persist it. A server restart requires a fresh synthetic login. Production auth is untouched. These public fixture identities are not a real identity system.

Mutations and idempotency records commit in one SQLite transaction. Duplicate approval also checks the durable receipt status. IDs are UUIDs, including after fixture reset. Idempotency replay returns current state rather than a stale balance snapshot. An accepted write followed by a lost response can be retried with the same key after an app restart. Only synthetic pending requests are stored on-device, separated by test identity; native uses the existing Expo SQLite package and web uses localStorage. Never reuse this unencrypted fixture queue for real financial data.

Account creation with opening balances, transfers, manual income/expense, version-checked transaction correction and undo, cash flow cycle and bills, savings goals and contributions, preferences and fixed-choice responses, mock capture, correction, deferred review, approval, discard and fixture reset are HTTP-connected. Other demo mutations deliberately show an unsaved-demo message in local API mode. Normal visual demo mode remains available with `android:preview`.

The server validates request shape, positive safe integer IDR amounts, calendar dates and account ownership. The UI changes accepted balances only from a successful server response. On failure it retains forms and marks data/confirmation uncertain; it does not invent success or poll in the background.

## Evidence

`npm run test:local-api` uses real loopback HTTP and temporary SQLite. It checks rejection, balances, repeated/concurrent writes, corrected approval, app-client recreation, server restart, isolation and a dropped response after commit. Device evidence and build results live in `.planning/phases/01-local-financial-flow/01-01-SUMMARY.md` when observed.

Node's built-in SQLite API is still marked experimental on the installed Node 23.9.0. This development-only adapter uses its documented DatabaseSync/prepare/transaction facilities, not a production infrastructure selection: https://nodejs.org/download/release/v23.9.0/docs/api/sqlite.html
