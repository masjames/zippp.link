# 04-17: Sign-in, Sheet setup, Drive receipts and disconnect inside the one UI

## Implemented
- `GET/POST /api/ledger/setup` (dark unless `ZIPPP_CONNECTED_LEDGER=1`): lists only owned `[zippp]` workbooks that parse as a ledger; `attach` links one without replacing an existing connection; `create` makes one `[zippp] <name>` workbook only on explicit request. It is guarded by a create claim; an uncertain create stays pending and never repeats.
- `src/connect-gate.tsx` (built from `src/ui` only): signed out / reconsent → Sign in with Google (Web: `/api/auth/login?next=/rn/demo`; native: the existing code-free handoff, bearer in SecureStore) → no ledger → use existing or Create my Sheet (default name from wording) → app. A Sheet value that can't be read shows its tab and row.
- Finance hook exposes `failureCode`/`failureDetail`; `gateFor()` maps codes to gate states.
- Capture in connected mode: photo → `/api/receipts/file` (user Drive) → `receipt.photo` command → inbox with empty fields for review. Drive photos show a "saved in your Drive" note instead of a broken image.
- Settings in connected mode: Disconnect Sheet and Sign out replace Reset demo data.
- 14 new wording keys under `app.connect.*`.

## Verified
- Root `npm test` 184/184 (setup route 2 new), tsc clean. Expo `npm test` 43/43, typecheck clean.
- `e2e/connected-gate.web.mjs`: signed out → Sign in with Google (login simulated, `next=/rn/demo` checked) → setup → Create my Sheet (one create request, title "My money") → Welcome "Set up my money". No console errors.
- `e2e/connected-ledger.web.mjs` still passes.

## Not verified
- Native handoff inside the gate on a device; live Google create, attach, Drive upload; production durable create claim (filesystem claim is dev-only and must become a durable store before enabling).
