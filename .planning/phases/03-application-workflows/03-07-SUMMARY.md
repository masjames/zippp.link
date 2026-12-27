---
requirements-completed: [APP-07]
---

# Local workspace recovery and freshness

The local Expo app displays the time of its last confirmed read or write. An unavailable workspace starts with a recovery action and no financial amounts. A failed request with a confirmed snapshot leaves the current screen and data in place and marks amounts as potentially out of date. A definite rejection explains that the request needs correction. A write with uncertain delivery keeps its operation key and blocks another write until its outcome is resolved. The app reports separately when it cannot inspect the local retry queue.

Refreshing preserves the current screen. A new screen starts at the top. Switching synthetic users clears the previous workspace and resets draft values, filters, and amount visibility. Statement confirmation appears above the scroll area after an accepted write, including a confirmed retry. Activity, spending, transaction details and upcoming payments have relevant empty or recovery states.

## Verification

- Maestro 2.12.1 passed the local Android recovery flow using an isolated fixture backend. It checked that a cold offline workspace exposed no financial navigation, that Activity retained its last checked snapshot across failed and successful refreshes, and that test user B did not see A's expense. The first expense response was intentionally dropped after the server accepted it. The explicit retry reused the same key and returned one expense at revision 1 with the same Rp3,799,887 balance. The baseline was Rp3,800,000.
- Both Android regression flows passed on the rebuilt app. Maestro saw statement confirmation above the scroll area without scrolling back, then found the accepted transaction. The Activity flow showed the no-matches state, used Clear search and filters, and navigated to Capture and Cash flow. [Visible statement confirmation](evidence/statement-confirmed-android.png).
- Root tests passed 123/123. Expo tests passed 22/22. Both TypeScript checks, the Next.js build, the Expo web production export and Git whitespace validation passed.
- The Android recovery screenshots capture the flow before the final banner spacing and draft-reset refinements. The status copy for an update in progress was refined after the Android regression run. [Unavailable workspace](evidence/workspace-unavailable-android.png), [stale Activity](evidence/workspace-stale-android.png), [pending expense](evidence/expense-awaiting-confirmation-android.png).

## Screen scope

- Home, Expense, Capture, Inbox, Receipt review, Income, Activity, Transaction, Spending, Accounts, Cash flow, Payment, Savings, Coaching, Settings and Well-being read the confirmed synthetic workspace. The previous M3 summaries cover the individual writes and actions. This recovery run covered Home, Activity and Expense at runtime.
- Welcome and Initial setup are preview screens reachable from the wide workbench. A mobile first-run path and authenticated onboarding remain open. The local fixture opens directly to Home by design. Full screenshot parity remains tracked in `apps/expo-compat/design/SCREEN-PARITY.md`.
- The recovery run used an isolated fixture ledger. Google Sheets and Drive, production identity and real device permission flows remain open.
