# v1.1 frame and test coverage

Prototype baseline: `apps/expo-compat/design/ZIPPP-Prototype-v1.1.html`. Status below is evidence, not a claim of parity. Preserve v1 review assets separately. Mock screens with equivalent native behavior can share an Expo screen. Each row needs a path test, back/cancel behavior, data state, and deliberate departures before phase close.

| v1.1 frame or flow | Existing / target Expo surface | What must be shown in QA | Status |
|---|---|---|---|
| Welcome → Choose a Sheet → Setting up → Sheet ready | `WelcomeScreen`, `ConnectGate`, `SetupScreen` | Existing OAuth and compatible Sheet behavior; local synthetic setup; no sample fallback on connected error. | Baseline exists; v1.1 regression pending |
| Today | `HomeScreen` | Today totals and exact shared forecast; Activity, expense, income, capture, inbox and Settings reachable. | 08-01 |
| Money | `MoneyScreen` planned in shared shell | Wallet headline excludes savings, separate sections, exact forecast, current spending and links. | 08-01; period interaction follows |
| Cash flow → Bill → Bill form | `PlansScreen`, `BillScreen` | Exact included bill IDs match estimate; retained edit and confirmed payment; late/paid/outside-cycle distinction. | 08-01, then regression |
| Payday, cycles/months, empty period, spending drilldown and date range | `PlansScreen`, `SpendingScreen`, Money/Activity period controls | Explicit dates, current metrics unchanged, same spending rows and period after drilldown. Keep supported cycle days. | Pending |
| Wallet balances, Cash/GoPay/bank Activity, edits and Add account | `AccountsScreen`, `ActivityScreen` and wallet edit | Stable-ID scoping; transfer signs; rename leaves ledger amounts intact; retain add/transfer flows even when a Pen button is not wired. | Pending |
| Activity, Transaction, Edit date | `ActivityScreen`, `TransactionScreen` | Existing search, filters, statement import and correction; eligible date edit moves spending without changing money; stale edit refused. | Pending |
| Adjust Cash, compare, post-confirm history | Cash Activity, adjustment input/preview and accepted history | Explicit acknowledgement; no charge/income/spending effect; idempotency, stale/no-op/cancel, sheet compatibility. | Pending and connected writes gated |
| What for / How much, Income | `ExpenseScreen`, `IncomeScreen` | Accessible entry and cancel; stable confirmed amounts after restart. No extra forms only for prototype parity. | Baseline exists; v1.1 regression pending |
| Capture, Receipts, Review | `ReceiptScreen`, `InboxScreen`, `ReceiptReviewScreen` | Permission/failure recovery, edit/defer/discard, mock OCR fallback and explicit approval. Connected OCR and credits require their own gate. | Baseline exists; v1.1 regression pending |
| Savings, Add/take out mock, Edit goal | `GoalScreen`, Money savings entry | Savings remains distinct; existing contributions and goals stay available; prototype withdrawal behavior is not authorized by visual parity. | Pending |
| Settings, Space, Privacy and Expo-only screens | `SettingsScreen`, `SpacesScreen`, `JoinScreen`, Coaching, Wellbeing, Web-only checkout | Existing scope and server denials, privacy, disconnect, no native checkout, notification consent. | Baseline exists; v1.1 regression pending |
