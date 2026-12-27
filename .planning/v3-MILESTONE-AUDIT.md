---
milestone: v3
audited: 2026-11-22
status: passed
scores:
  requirements: 10/10
  phases: 1/1
  integration: 3/3
  flows: 7/7
gaps:
  requirements: []
  integration: []
  flows: []
nyquist:
  compliant_phases: []
  partial_phases: ["03"]
  not_validated_phases: []
  missing_phases: []
  overall: partial
tech_debt:
  - phase: 03-application-workflows
    items:
      - Visual deviation review is manual; automated capture verifies viewport coverage and render health, not pixel parity.
      - Next build emits the existing middleware convention deprecation warning; no runtime failure.
---

# M3 milestone audit: Application workflows

**Passed for the synthetic local workspace.** GSD Core 1.22.0 identifies `v3` as Phase 3 only (ten plans, ten summaries). M1 and M2 were checked as integration dependencies, not reopened. Cross-checking the [requirements traceability](REQUIREMENTS.md#m3-traceability), [phase verification](phases/03-application-workflows/03-VERIFICATION.md), and GSD `summary-extract` yielded 10/10 satisfied, no orphaned requirements. All ten plans passed GSD structure validation. The audit and integration checks were performed inline; no independent checker, archive move, tag, or Git write was run.

## Gaps closed and retested

| Finding | Resolution and proof |
|---|---|
| The HTTP suite inherited `CI`, so the development-only fixture host refused to start. | Scope the opt-in to the isolated test process and restore the four gate flags after the test. Exercise the real direct-handler and Next-route denial with CI and opt-in both set. Runtime gates are unchanged. Root tests pass both with and without CI; the targeted HTTP suite also passes with inherited `CI=1 VERCEL=1`. |
| The Payment details visual evidence paired the reference's populated bill with Expo's blank add form. | The parity harness now opens the saved Internet payment from Cash flow and asserts the name, amount, and edit action. Both target sizes were visually reviewed; differences and updated boards are in [SCREEN-PARITY.md](../apps/expo-compat/design/SCREEN-PARITY.md). The earlier captures remain unchanged. |
| A Maestro recovery rerun backed out of Expense when `hideKeyboard` sent Back with no on-screen keyboard. | Target the two inputs below their labels and use Enter after the description. The corrected flow passed on the same emulator. Initial discovery/relaunch retries also required IPv4 ADB and waiting for the dev client to load before starting the flow. |
| Missing GSD verification and coverage artifacts; the Brand v3 prerequisite heading also matched the `v3` milestone token. | Added Phase 3 verification and a validation map, mapped the ten summaries to the requirements, and gave M3 an explicit ROADMAP scope. `roadmap.analyze` finds one complete phase, no checkbox conflicts or missing phase details. |

## Fresh verification

| Command or check | Result |
|---|---|
| `npm test` and `CI=1 npm test` | 123/123 each, exit 0 |
| `CI=1 VERCEL=1 npm run test:local-api` | 2/2, exit 0; synthetic test opt-in is scoped, real deployment gates still fail closed |
| `npx --no-install tsc --noEmit --incremental false` | Exit 0 |
| `npm run build` | Exit 0, 106/106 static pages in a secret-free temporary source copy with in-root dependencies; the first symlink-based setup was rejected by Turbopack before compile |
| `npm test --prefix apps/expo-compat` | 23/23, exit 0 |
| `npm run typecheck --prefix apps/expo-compat` | Exit 0 |
| `EXPO_NO_DOTENV=1 EXPO_OFFLINE=1 npm run export:web --prefix apps/expo-compat` and `capture-app-parity.cjs` | Both exit 0, 36/36 paired captures, zero Expo page errors or horizontal document overflow |
| Maestro 2.12.1, `workspace-recovery.android.yaml` on `emulator-5554` | 1 flow, exit 0. Verified cold unavailability, stale and refreshed Activity, pending expense and identity isolation. The [proxy evidence](phases/03-application-workflows/evidence/m3-audit/recovery-writes.json) shows one Rp113 expense, same operation key and revision 2, and unchanged Rp3,799,887 balance on replay. |
| `git diff --check` | Exit 0 |

The Next build used an allowlisted copy without environment files; Expo disabled dotenv and host verification used loopback-only outbound networking. No production or Google calls, real financial data, secret access, or paid extraction. The temporary proxy and Metro were stopped, the ADB reverse mapping was restored, and the existing fixture database and Expo Android host were preserved.

## Integration and E2E coverage

| Integration path | Result |
|---|---|
| M1 loopback client → scoped SQLite fixture service → confirmed snapshots | Passed: HTTP rerun, plus Android recovery with real loopback writes and same-key retry |
| M2 Brand v3 and platform picker → M3 expense/import | Passed: current screen rerun; prior web picker keyboard/touch/focus and M3 statement walkthroughs, not inferred from screenshots |
| Phase 3 actions → shared ledger, Activity, balances and upcoming totals | Passed: current HTTP assertions plus recorded browser and Android walkthroughs |

The seven journeys are onboarding and identity switch; manual entry and mock receipt review/correction/undo; account transfers and savings; schedule/edit/pay; statement preview and confirmation; preferences/coaching/well-being; and offline/recovery. The [verification table](phases/03-application-workflows/03-VERIFICATION.md) distinguishes the current reruns from each earlier runtime observation. [Nyquist coverage](phases/03-application-workflows/03-VALIDATION.md) is partial only because visual deviation judgment is manual. No claim of exact visual parity, iOS or real-device verification, authenticated Google integration, or release readiness.

## Next gate

M3 is closed in place. M4 discussion is blocked on owner confirmation of access to a non-production Google Cloud project and registration of a development OAuth client with a test account. For the existing local web flow the callback defaults to `http://localhost:3000/api/auth/callback`. Confirm the approved project and setup status without sharing credential values. Live Google verification would require separate permission; no M4 implementation or Google calls were started.
