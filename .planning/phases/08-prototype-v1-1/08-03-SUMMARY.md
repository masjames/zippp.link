---
phase: 08-prototype-v1-1
plan: '03'
status: complete
---

# 08-03: Wallet history, rename and date-only correction

Money opens Activity scoped by stable wallet ID. Transfers appear with the correct direction in both wallet histories and once globally. A previous expense-period scope clears on wallet entry without changing Money's selected period. Local-only wallet rename preserves ID/kind/balance, and manual expense date correction preserves transaction ID, other fields, and all balances. The connected server explicitly refuses the two new write capabilities while retaining the old edit payload. No schema changes.

- Intentional RED on real synthetic local HTTP and browser: `/tmp/zippp-08-03-red.log` and `/tmp/zippp-08-03-ui-red.md`. The actual-HTTP suite then passed 4/4; connected fail-closed route test 1/1, reducer tests 15/15, root tests 194/194, and scoped API TypeScript check passed. Exact outputs and changed files: `/tmp/zippp-08-03-api-ready.md`.
- Expo Web QA passed both 390×844 and 360×715 via authenticated loopback/SQLite: scoped/directional transfers, rename persistence, date move from leap day 2024-02-29 to 2024-03-02, stable IDs, and unchanged wallet/savings/forecast values. Rp50,000 moved from the prior recorded-spending period to the current one. Browser reload and SQLite read-back passed.
- 08-01 forecast/receipt/manual navigation and 08-02 period regressions passed at both widths. Expo tests 53/53, direct typecheck passed, scratch Web export 13 bundles/10 static routes passed with `--max-workers 2`. The prior uncapped export/workspace cache failures remain logged. Full report, commands and screenshots: `/tmp/zippp-08-03-qa-result.md`.

Updated Android proof remains pending until consolidated local QA. No live provider access, deployment, distribution, Git writes or file removals. Cash reconciliation opens as the next local-only card; 07-04 and workbook compatibility remain gates on connected adjustment.
