---
phase: 08-prototype-v1-1
plan: '04'
status: complete
---

# 08-04: Local Cash reconciliation

Cash Activity offers a local-only count → compare → explicit confirm flow. The existing authenticated ledger command surface atomically compares the expected Cash balance and records one immutable, neutral adjustment in local state, outside transactions. The server derives the delta and reuses owner/Space-scoped idempotency. Cash and the forecast change; income, expenses and historical spending do not. Connected writes remain explicitly blocked and there is no Sheet schema change.

- RED: `/tmp/zippp-08-04-cash-red.log` and `/tmp/zippp-08-04-ui-red.md` show missing capability after authenticated local HTTP/SQLite and existing Cash history. Local HTTP suite then passed 5/5; connected route/reducer gates passed; root suite 196/196; scoped API typecheck passed. See `/tmp/zippp-08-04-api-ready.md` for exact commands and the stale generated root typecheck limitation.
- QA Web PASS at 390×844 and 360×715 with actual loopback HTTP/SQLite. Cancel and equal count made no POST or state change; one confirmed adjustment changed Cash Rp88,000 → Rp91,000 and forecast Rp2,028,000 → Rp2,031,000. Savings, prior spending and all transaction rows were unchanged, and browser reload showed the same one event. API suite covers negative/zero count, stale/no-op/overflow, replay, legacy snapshots, restart and Space isolation.
- 08-01/02/03 browser regressions passed at both sizes. A long-running Metro OOM interrupted one compact wallet run; a fresh-process rerun passed. Expo 54/54, direct typecheck and scratch Web export passed. Commands, logs and screenshots: `/tmp/zippp-08-04-qa-result.md`, `/tmp/zippp-08-04-qa.SYduLq/`.

Android QA now moves to the separate 08-05 consolidated parity card. No debug or release distribution, connected provider proof, file removal, or Git writes. Connected Cash stays gated on 07-04 writer safety and workbook compatibility.
