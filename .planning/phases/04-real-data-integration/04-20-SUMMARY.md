---
requirements-completed: [DATA-05, DATA-12, DATA-14]
---

# Live Google pass of the one UI (Web and Android, test account)

Owner approved live writes on the dedicated test account on 2026-11-24. Claude ran
`bash scripts/oauth-smoke-local.sh --live-ledger --client-json <owner file outside repo>`;
the runner parsed the OAuth client JSON itself and passed the values only to the
isolated localhost server. The assistant never read or printed them. The owner chose
the account and gave consent in emulator Chrome; the assistant drove everything else
with adb/uiautomator. No production, no paid extraction.

## Evidence (server request log statuses, screen text read from the device)

Web (Expo Web export in emulator Chrome, cookie session):
- Google sign-in callback 307 → `GET /api/ledger` 404 (no ledger) → setup 200 →
  **`POST /api/ledger/setup` 201**: created `[zippp] My money` in the test Drive.
- `GET /api/ledger` 200: the new workbook parses.
- Onboarding account `BCA Live` 500000 → `POST /api/ledger` 200; expense 42000 with
  description `=1+1 Lunch` → `POST /api/ledger` 200. Home: Spent today Rp42.000.
- Full page reload → `GET /api/ledger` 200; Home shows Rp42.000 and the row
  `=1+1 Lunch` literally (RAW write, not evaluated; a formula cell would have failed
  the fail-closed parse).

Android (Expo dev client, native code-free handoff, bearer in SecureStore), after a
runner restart wiped the stored connection:
- `POST /api/auth/native/begin` 201 → Chrome consent → `POST /api/auth/native/redeem` 200.
- `GET /api/ledger` 404 → setup offered **Use [zippp] My money** (owned workbook that
  parses) → attach `POST /api/ledger/setup` 200, no second workbook.
- Home read Rp42.000 / `=1+1 Lunch` / BCA Live written earlier from Web.
- Choose photo → `POST /api/scan/manual` 200 → **`POST /api/receipts/file` 200** (Drive,
  `[zippp] receipts`) → `POST /api/ledger` 200 (`receipt.photo`). Inbox: 1 awaiting
  review, "Needs details"; review screen shows "Photo saved in your Google Drive." with
  empty amount/merchant/date. Nothing was guessed.
- Settings → Disconnect Sheet → `POST /api/sheets/disconnect` 200 → `GET /api/ledger`
  404 → setup gate offers the Sheet again (it stays in Drive).
- Session closed; server, reverse rules and scratch data removed (verified).

## Bugs found live and fixed
- Account pickers defaulted to the demo id `daily`. Attaching an existing Sheet left it
  in place, so the photo receipt got `ACCOUNT_NOT_FOUND` (404). `demo.tsx` now falls
  back to real account ids whenever loaded accounts change. Retry passed.
- Connected mode showed fixture copy: "local service rejected", "saved on your
  computer", "local, unencrypted storage", and **Try a sample capture** with the mock
  note. Added `demo.sheet*` wording (Loading, Working, Unavailable, Stale, Rejected,
  QueueUnavailable, SavedExpense, Unwired, CaptureFootnote) and hid sample capture.

## Known residue and gaps
- One orphan receipt JPEG in the test account's `[zippp] receipts` folder from the
  failed first photo attempt (uploaded, then the receipt command was refused). The
  retry uses a new scan id, so it uploads a new file. Follow-up: reuse the uploaded
  file id on retry, or clean up unreferenced uploads.
- The isolated Next dev server stopped by itself twice mid-session (no memory kill
  found). Cause unknown; the runner now records exit code and log tail.
- Emulator recipe for live runs: unrestricted network and `-gpu swiftshader_indirect`
  (Chrome draws black with `-gpu host`). Documented in `.maestro/README.md`.
- Not covered: iOS, production, statement import over the connected ledger, Space
  invites in the one UI, top-up restyle.

## Gates after fixes
Root `CI=1 npm test` 184/184; Expo tests 43/43; Expo typecheck and root tsc clean;
Web e2e `connected-ledger` and `connected-gate` pass on Expo Web 8096 (synthetic).

## Follow-up (2026-11-24): photo retry reuses the Drive upload
The orphan JPEG came from a retry uploading a second copy. `src/upload-once.ts` remembers the Drive
file id per picked photo (gallery `assetId`, since the picker re-encodes and changes the uri) until
its receipt is saved; failed uploads are not remembered. The store uses it in `pickPhoto`.
Unit test `tests/upload-once.test.mjs` (2 cases) passes; Expo 45/45. The connected fixture gained
synthetic `/api/scan/manual`, `/api/receipts/file` (upload counter) and `FAIL_RECEIPT_PHOTO_ONCE=1`;
`.maestro/network/photo-retry.android.yaml` has not passed on the device yet (emulator ANR/start
timeouts during Maestro startup after several reboots), so device proof is still open. Web picks
have no asset id, so a Web retry still uploads again. The existing orphan file in the test account
was not deleted.
