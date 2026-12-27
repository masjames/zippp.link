# 04-13: Connected ledger developed; synthetic gates passed, device and live pending

Executor: Claude (pi rate-limited; owner direction 2026-11-23). No Git writes. No live Google or production calls in this slice.

## Implemented
- **Append idempotency** (`sheets/append`): before any spend, reads the Receipt ID column of the user's Sheet (`readColumnValues`, `receipt-presence.ts`). Present means success with `duplicate: true`, no row and no charge. Unreadable means `503 APPEND_UNCONFIRMED` with no write. A per-process in-flight lock returns `409 APPEND_IN_PROGRESS`. Previously a retry without Upstash could duplicate rows.
- **Summary and cache** (`cashflow/legacy-summary`): now accepts the mobile bearer (still gated by `MOBILE_API_ENABLED`), adds `refresh=1` and `freshness`. `ledger-cache.ts` scopes entries by user and spreadsheet, 2 min fresh, 24h stale fallback marked `stale: true`. Remote cache only with Upstash plus `TOKEN_ENCRYPTION_KEY` (encrypted), else memory. Invalidated after successful or uncertain appends, disconnect, Web logout and workspace delete.
- **Receipt files** (`receipts/file`, `receipt-files.ts`): JPEG of 5 MB or less to the user's Drive folder `[zippp] receipts` (drive.file). Idempotent per Receipt ID via appProperties. The append links `photoFileId` only after Drive confirms the caller owns the file and it carries the same Receipt ID.
- **Disconnect** (`sheets/disconnect`, `disconnect.ts`): removes only the caller's workspace link and cache; Google data untouched.
- **Native client and UI**: `summary`, `recordExpense` (server-issued scan id kept in SecureStore until confirmed, reused on retry only for an identical expense), `disconnectSheet`. `native-account.tsx` shows totals, latest, freshness and stale notice, a quick expense form with an optional camera receipt photo (uploaded once under the expense scan id, then linked), and Disconnect. 16 new wording keys under `app.native.*`; Expo copy regenerated.
- Contract reference updated (section 7.10 and 7.6 in `zippp-context-for-claude.md`).

## Verified (synthetic)
- Root `npm test` 174/174 (13 new: append 5, summary 4, receipt files 3, disconnect 1). `npx tsc --noEmit` clean.
- Expo `npm test` 42/42 (7 new native ledger client tests, including one photo upload per scan id across a lost response). `npm run typecheck` clean. `export:web` exported.
- Isolated Next build (copy without env files): compiled, 110/110 static pages.

## Not verified yet
- Android device run of the new connected section (the emulator gate from 04-12 is still blocked).
- Live: real Sheet append, read-back, Drive upload, disconnect against the test account. The live runner's billing configuration decides whether a manual entry spends a test credit (existing contract, unchanged).
- iOS not attempted.
