# Statement import into the connected Sheet

Bank statements (CSV/XLSX, up to 100 rows / 256 KB) can now be imported in connected mode, into the
user's own Sheet, with the same review-then-import flow as the local fixtures.

- `POST /api/ledger/statement` parses with the existing `parseStatement`, checks the account exists
  in the user's Sheet, marks rows already in the Sheet (same `statementKey`) as duplicates, and
  stores the preview. Nothing is written to the Sheet at this step.
- Preview storage `src/lib/ledger/statement-preview.ts`: per user and Sheet, 15 minutes, using the
  ledger cache's rule (process memory; encrypted remote only when encryption is configured;
  `disposableStore()` exported from `ledger-cache.ts`). A newer preview replaces the older one.
- `POST /api/ledger` with `statement.import` loads the preview, applies it through the unchanged
  reducer (`mutateLedger` now accepts the preview hooks), and deletes it once written. Used,
  replaced, other-user or missing previews return `STATEMENT_REVIEW_EXPIRED` 409.
- Shared route helpers moved to `src/lib/ledger/route-context.ts`.
- Client: Activity shows Import statement in connected mode (the client already posted to
  `{ledger}/statement`). `StatementImport` now uses only `src/ui` parts: `SelectField`, `Button` and a
  new `CheckRow` (native checkbox / UI SDK `checkbox`), so the agent bridge sees each row's state.
  The native label stays "title, detail", which the local `statement-import.android.yaml` taps.
- Contract doc: new section 7.17 documents the whole connected ledger API (missing since 04-13).

## Evidence
- `src/app/api/ledger/statement/route.test.mjs`: auth 401, wrong format 400, unknown or other user's
  account 404, preview writes nothing to the Sheet, other user cannot import 409, invalid selections
  400, import adds 2 rows with the right balance and RAW writes, a used preview 409, rows read back
  from the Sheet, the second user's Sheet untouched, re-upload all duplicates, newer preview
  replaces older.
- `e2e/statement.web.mjs` (real parser, duplicate check and reducer behind route stand-ins): open
  Activity → Import statement → choose CSV → invalid row 3 reported → check two rows → Import
  selected (2) → saved, balance 100000 + 12000 − 3000 → same file again shows no new rows.
- Root 185/185, root tsc; Expo 45/45, typecheck, `--noUnusedLocals` clean, Web export.
  Web e2e connected-ledger, connected-gate, spaces, statement, topup pass.

## Not done
- No Android run for connected statement import (fixture has no statement endpoint); the native file
  picker path is the same as the local flow's.
- No live Google run of statement import.
- `src/design/AccountSelect(.web).tsx` is now unused; left in place.
