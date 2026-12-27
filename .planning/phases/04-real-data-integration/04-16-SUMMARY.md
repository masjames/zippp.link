# 04-16: Connected ledger in the one UI (synthetic verified)

Order changed from the roadmap: connected data before the 04-15 screen split, because the 18-screen app already had a command seam (`finance.run`).

## Implemented
- `src/lib/ledger/commands.ts`: the pure command reducer, extracted from the local SQLite service, which now uses it. Connected mode refuses `receipt.mock` and `fixtures.reset` and adds `receipt.photo` (a pending receipt with only a Drive file link; every field empty until reviewed).
- `src/lib/ledger/sheet-format.ts`: state ⇄ readable tabs `Accounts, Transactions, Bills, Receipts, Settings, Journal, _zippp_ops` (hidden). Fails closed on unreadable hand edits (`LEDGER_UNREADABLE` with tab and row). The starting ledger is empty: no invented accounts.
- `src/lib/ledger/connected.ts`: per-user lock, idempotency through `_zippp_ops` (same key + same command replays; different command conflicts), and a revision check before writing (`LEDGER_CHANGED`).
- `src/lib/ledger/google-io.ts`: `values:batchGet` reads and a single `values:batchUpdate` write with `valueInputOption: RAW` (no formula evaluation); stale rows are blanked in the same request. `createLedgerWorkbook` exists but is not called yet (live write; needs owner approval).
- `src/lib/ledger/connection-store.ts`: user → ledger spreadsheet id (metadata only). Disconnect also removes it.
- `GET/POST /api/ledger`: cookie or bearer, dark unless `ZIPPP_CONNECTED_LEDGER=1`.
- Expo: `createConnectedFinanceClient` (same protocol and pending retry as local), `connected-session` (native SecureStore bearer / Web same-origin cookie), `useLocalFinance("connected")`. The 18-screen app's `EXPO_PUBLIC_ZIPPP_CONNECTED=1` mode hides sample actions, synthetic identity and statement import, with connected copy for Welcome, Setup and Refresh.

## Verified
- Root `npm test` 182/182 (connected ledger 6, ledger route 1 new). `npx tsc --noEmit` clean. `npm run test:local-api` 2/2 after the reducer extraction.
- Expo `npm test` 43/43 (connected client retry and auth 1 new). Expo typecheck clean.
- `apps/expo-compat/e2e/connected-ledger.web.mjs` (Playwright, Expo Web, real reducer over an in-memory Sheet): Welcome → Set up my money → account BCA 500000 → Record expense Lunch 42000 → Sheet Accounts balance 458000 and the Transactions row present → reload shows Rp42.000 and Lunch from the Sheet. No console errors.

## Not verified
- Real Google Sheets I/O (batchGet/batchUpdate against a live workbook), workbook creation, Android device render of connected mode, statement import in connected mode.
