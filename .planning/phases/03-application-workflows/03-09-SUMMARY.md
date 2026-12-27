---
requirements-completed: [APP-09]
---

# Application screen comparison

Compared all 18 application screens in the exported Expo Web application with the HTML prototype at 360 × 715 and 390 × 844. The captures use the same date, language, and synthetic sample scenario. The [screen matrix and comparison boards](../../../apps/expo-compat/design/SCREEN-PARITY.md) record the observed differences and the capture command.

Fixed a web startup hydration error by rendering a stable loading state until the browser mounts. Welcome now places its actions below the introduction. Receipt review and income entry put the amount first. Activity and Spending reuse the same transaction row, and Spending opens the selected transaction directly. Accounts shows the everyday balance separately from savings.

## Verification

- The final Expo Web export rendered all 36 screen and viewport combinations with zero browser page errors and zero horizontal page overflow. Direct startup at both narrow widths also passed.
- Root tests passed 123/123 and Expo tests passed 22/22. Both TypeScript checks, the Next.js build, the Expo Web export, and Git whitespace validation passed.
- Maestro 2.12.1 passed the Android Activity flow on the synthetic local API. It verified the empty search state, clearing the search, and navigation to Capture receipt and Cash flow.
- Maestro passed Home → Spending details → This week → the [Rp42,000 Lunch transaction](evidence/spending-transaction-android.png) → Spending details → Home. The first run timed out while scrolling the larger fixture history. The flow passed after increasing the scroll timeout, with the same app code and data.
- The screenshots show browser layout coverage. The matrix records remaining layout differences and retains the prior matching design rows with their original evidence.

## Open workflow

The payment reference can open and edit a scheduled payment. The local application supports creating a payment and marking it paid from Cash flow. Editing an unpaid payment remains open, including checking that the edit updates the forecast without creating a ledger entry. The visual matrix also records differences in cash flow navigation, transaction date editing, and the Settings layout.
