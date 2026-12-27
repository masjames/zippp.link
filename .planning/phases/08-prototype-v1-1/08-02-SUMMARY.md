---
phase: 08-prototype-v1-1
plan: '02'
status: complete
---

# 08-02: Spending periods and matching Activity

The existing Expo Money screen now offers inclusive payday cycles and calendar months, with an expense-only Activity drilldown that uses the same query and bounds. Wallets, savings, forecast and current included bills remain independent. Normal Activity search/filter/import and Clear remain available; no ledger or connected contract changed.

- Intended missing-picker RED was reproduced after an authenticated real loopback/SQLite snapshot, as recorded in `/tmp/zippp-08-02-red-confirmed.md`.
- A Web-only `findNodeHandle` exception initially blocked interaction. Expo guarded the native focus effect and typechecked the repair. QA verified the repaired app at **390×844 and 360×715**, including full inclusive month/cycle bounds, leap day, year crossing, empty period, transfer/income exclusion, and restoration of ordinary Activity. The tests observed unchanged wallet, savings and forecast totals.
- The earlier 08-01 real-HTTP tracer also passed at both sizes, including Today masking and a service/browser restart. Final logs, commands and screenshots: `/tmp/zippp-08-02-after-focus-qa.md`, with artifacts under `/tmp/zippp-08-02-qa.wxffxR/`. Expo suite 52/52, focused model tests 8/8, typecheck and scratch Web export were recorded; final focus repair separately passed typecheck. QA retained the intermittent Metro/heap errors and successful fresh-process rerun.
- No redesigned Android/device run or connected proof. Keep native visual QA for the consolidated local regression card. Nothing deployed, uploaded or committed.
