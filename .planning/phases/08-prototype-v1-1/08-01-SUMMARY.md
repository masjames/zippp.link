---
phase: 08-prototype-v1-1
plan: '01'
status: complete
---

# 08-01: Core Pen layout, local Web verified

Today, Money, Cash flow, Activity and primary navigation now use the v1.1 Expo visual hierarchy and the actual snapshot, not prototype numbers. Today retains masked balances by default, manual entry, Capture, receipts and recent transactions. The shared estimate uses the same date and included bill set on all three surfaces. Money keeps savings separate. No server write contract changed.

## Verification

- GPT-6 Luna QA ran `apps/expo-compat/e2e/local-finance-v11.web.mjs` against sanitized Expo Metro on loopback 8099 and the real synthetic HTTP/SQLite fixture on 4328: PASS at **390×844** and **360×715** (compact switch). Observed hide/reveal, manual/Capture navigation, Money and Activity, wallet Rp2,840,000, savings Rp350,000, bills Rp800,000, remaining Rp2,040,000, and service/browser restart. No non-loopback test requests.
- QA captured and compared four screens at each size against the approved Pen HTML. Core hierarchy matches directionally. Local banner, data, payments/settings controls, and search/filter controls deliberately differ. Not pixel parity or confirmation that the later `.pen` save was exported.
- Expo test **52/52**, typecheck PASS, and scratch Web export PASS (10 static routes; Metro capped to 2 workers after the default-worker attempt failed). Maestro YAML parse PASS, no execution on redesigned Android.
- Commands and output: `/tmp/zippp-08-01-qa.p7jKIJ/QA-REPORT.md`; final logs and side-by-side boards beside it. See [verification history](08-01-VERIFICATION.md) for prior Next source-only builds and the **pre-redesign** Android Maestro pass. No deployment or connected provider evidence.

## Open after this card

A redesigned Android visual run is still needed. 08-02 adds the missing period picker and matching expense-only Activity; wallet history/rename, date correction, and Cash reconciliation are later cards. Scope remains local; release decisions are separate. No Git writes or commits.
