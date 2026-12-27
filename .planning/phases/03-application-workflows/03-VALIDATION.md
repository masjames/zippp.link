---
phase: "03"
slug: application-workflows
status: validated
nyquist_compliant: false
wave_0_complete: true
created: 2026-11-22
---

# Phase 3 validation coverage

Reconstructed inline for the M3 audit. Every M3 task has runnable checks; APP-09 also requires human comparison to document deviations, so full automated Nyquist compliance is not claimed. There are no missing test dependencies. The product acceptance result is in [03-VERIFICATION.md](03-VERIFICATION.md).

| Plan/task | Requirement | Automated checks | Result |
|---|---|---|---|
| 03-01 | APP-01 | Local HTTP: account creation, concurrent transfers, replay and server restart | Green, rerun |
| 03-02 | APP-02 | Local HTTP: correction, receipt provenance, versions and undo | Green, rerun |
| 03-03 | APP-03 | Local HTTP: cycle settings, scheduled versus paid, recurrence and undo | Green, rerun |
| 03-04 | APP-04 | Local HTTP: goals, contribution balances, replay and undo | Green, rerun |
| 03-05 | APP-05 | Local HTTP: settings, isolation, coaching opt-in and fixed-choice responses | Green, rerun |
| 03-06 | APP-06 | Local HTTP: CSV/XLSX, review and confirmation; Android CSV Maestro journey | Green, HTTP rerun; Android prior plan evidence |
| 03-07 | APP-07 | Local HTTP: pending writes and same-key recovery; Android Activity, spending and workspace recovery Maestro journeys | Green, HTTP and Android recovery rerun; Activity and spending also have prior plan evidence |
| 03-08 | APP-08 | Local HTTP: setup persistence, replay and ownership; Android onboarding Maestro journey | Green, HTTP rerun; Android prior plan evidence |
| 03-09 | APP-09 | Expo Web export and browser harness: 36 screen/viewport captures, startup, errors and overflow | Green, rerun; deviation review is manual |
| 03-10 | APP-10 | Local HTTP and Expo unit checks: bill edits and ledger invariants; browser populated form at both sizes; Android payment-edit Maestro journey | Green, HTTP/unit/browser rerun; Android prior plan evidence |

Run `npm run test:local-api` for the quick non-watch HTTP gate (2/2 tests, ~2s in the audit) and `npm test` plus `npm test --prefix apps/expo-compat` for the full automated code gate. The actual assertions for all HTTP rows are in `src/lib/local-finance/service.test.mjs`. The screen harness command is in `apps/expo-compat/design/SCREEN-PARITY.md` and the Android commands are in `apps/expo-compat/.maestro/README.md`. Run the targeted check after changes and the full gate before marking a plan verified. Human comparison is limited to APP-09 deviation review; use the paired boards at both sizes and record observations in the matrix.
