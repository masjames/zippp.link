---
requirements-completed: [APP-06]
---

# Local CSV and XLSX statement import

Activity accepts local CSV and XLSX files up to 256 KiB and 100 data rows. It requires the documented date, description and signed whole-IDR amount columns. The account chooser uses the existing UI SDK React DOM control on web and React Native controls on Android. The review shows valid rows, skipped matches and invalid data-row numbers. The user selects and confirms rows before any balance changes.

The local API reuses the existing parser and discards the uploaded bytes. It keeps one normalized review per identity and Space. Reviews expire after 15 minutes and are deleted on the next authenticated API request. It rechecks exact transaction matches and writes the approved batch atomically. Confirmation retries use the existing idempotency records. Exact matches can include separate purchases with identical values, so this conservative rule skips those too. Undo lets a user import the row again.

## Verification

- Browser checks at 390×844 and 360×715 used the actual local HTTP API. They exercised keyboard selection, CSV and XLSX confirmation, balance and count changes, reupload duplicate warnings, reload and test workspace isolation.
- HTTP tests exercised invalid rows and headers, row limits, a genuine XLSX fixture, unauthorized and cross-Space review, duplicate selections, atomic rejection after an intervening write and replay after restarting the server. Both local Next routes return 404 with the local gate disabled.
- The Android emulator opened the system document picker, loaded the synthetic CSV and displayed its amount and duplicate warning. The account balance and transaction count were unchanged at preview. The Maestro 2.12.1 statement flow passed after accounting for the scroll position and checked the accepted row in Activity. The local API confirmed one matching transaction, a Rp1,100 decrease and one new revision. Showing the success feedback without scrolling is tracked in 03-07. The production web export exposed no fixture import control or fixture API calls.
- The local Maestro Android suite passed 2/2 flows. The second flow checked Activity's no-matches state, clearing the search and navigation to Capture and Cash flow.
- Root tests 123/123, Expo tests 22/22, both TypeScript checks, Next build, Expo web development and production exports, Expo Android JS export, plan validation and Git whitespace checks passed.
- Screenshots: [CSV review at 390×844](evidence/statement-csv-review-390x844.png), [XLSX review at 360×715](evidence/statement-xlsx-review-360x715.png) and [Maestro CSV review on Android](evidence/statement-csv-review-android.png).

This slice uses synthetic fixtures. Bank-specific column mapping and authenticated Google Sheets writes remain open. M3 remains active for navigation and state verification.
