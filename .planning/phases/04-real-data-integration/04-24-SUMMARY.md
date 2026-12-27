---
requirements-completed: [DATA-05]
---

# Live in-app Sheet create from native Android (closes DATA-05)

Owner approved the live write on 2026-11-24. Runner: `bash scripts/oauth-smoke-local.sh --live-ledger
--client-json <owner file outside repo>`; emulator with open network and `-gpu swiftshader_indirect`.
The owner chose the test account and consented; the assistant drove the app.

- Native code-free sign-in: `POST /api/auth/native/begin` 201 → Chrome consent → `/api/auth/callback`
  200 → `POST /api/auth/native/redeem` 200 → `GET /api/auth/mobile/me` 200 → `GET /api/ledger` 404
  (fresh server, no connection) → setup.
- The setup screen offered the existing `[zippp] My money` and a create form. With the name changed
  to "Android create" and **Create my Sheet** tapped: `POST /api/ledger/setup` **201**, then
  `GET /api/ledger` 200 (the new workbook reads as a ledger), first account "BCA Android" 250000
  `POST /api/ledger` 200, Home shown. The workbook `[zippp] Android create` is owned by the test
  account. Not deleted.
- Session closed; server, port rules and scratch data removed.

## Bug found and fixed
The browser "Return to ZIPPP" link pointed at `zippp-expo-compat:///native-account?check=oauth`, the
screen deleted with the old UI, so the app showed "Unmatched Route" (sign-in itself had already
succeeded). The callback now links to `zippp-expo-compat:///demo`; `app/native-account.tsx` redirects old
links to `/demo`. The native-oauth test now expects the new link. Two earlier consents in this session
expired (10-minute native ticket) because they landed in the runner's Web tab; the owner retried.

## Evidence
Root 188/188, root tsc clean; Expo 45/45 and typecheck clean.
