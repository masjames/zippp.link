---
requirements-completed: [APP-01]
---

# Local accounts and transfers

Expo setup and Accounts & balances submit account creation to the persistent local API. Opening balance is an account balance and creates no income entry. Transfers validate both accounts and available funds on the server, atomically write the debit, credit and Activity entry, and use the existing retry key. The selected test user's server confirmation updates the app state.

## Verification

- Expo browser at 390×844 created a test account with Rp120,000, then moved Rp25,000 into Savings. The source displayed Rp95,000, the destination increased by Rp25,000, and Activity showed the transfer. Reloading the browser retained the account and balance. After restarting the local API process, a fresh HTTP session returned the same balance and transfer. Test user B's records were unchanged and lacked both new records.
- HTTP integration checked invalid amounts and account kinds, same-account and cross-user rejection, account creation replay, and concurrent transfer attempts against the same balance. With Rp100 available, only one of two Rp80 debits succeeded. The transfer maintained the combined balance, preserved expense and income rows, and replayed after the server reopened SQLite with the same revision and state.
- Root tests 123/123 and Expo tests 22/22 passed. Both typechecks, Next build, and Expo production and development web exports passed. GSD plan structure and Git whitespace checks passed.
- Browser screenshot: evidence/accounts-after-reload-390x844.png. Android and iOS device interaction for this slice remain unverified.

M3 remains active. The next slice is transaction corrections and undo, including consistent balance effects and preservation of approved receipt provenance. Cash flow, bill and goal changes, import, and broader app state coverage are still ahead.
