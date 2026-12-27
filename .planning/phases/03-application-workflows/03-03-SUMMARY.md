---
requirements-completed: [APP-03]
---

# Local cash flow settings and bills

Cash flow cycle day, new bills, recurrence and reminder preferences now persist through the local API. Saving an upcoming bill leaves account balances and Activity unchanged. Recording payment asks the user to choose the account used and writes the expense, balance and bill status together. The flow records an already-paid bill. It does not move money or deliver reminders.

Monthly bills generate their next occurrence on payment. Dates clamp to the end of short months and recover the original day afterward. Undo reopens the paid bill and removes the generated next occurrence if unpaid. When that occurrence has also been paid, reverse the newer payment first. Existing seed bills remain readable.

## Verification

- Expo browser at 390×844 rejected cycle day 29 and saved day 19. It scheduled an Rp23,000 monthly bill due January 31 without debiting any account. Recording payment from E-wallet deducted Rp23,000 once while Main bank stayed unchanged. The February 28 occurrence, cycle day, payment and balance survived reload and a full API restart. The other test user's state was unchanged.
- HTTP integration rejected invalid dates, out-of-range cycle days and cross-user payment. Two concurrent requests produced one payment. January 31 advanced to February 28 and then March 31. Undo order, restoration and idempotent replay after restarting SQLite were checked.
- Root tests 123/123 and Expo tests 22/22 passed. Root and Expo typechecks, Next.js build, Expo development and production web exports, plan validation and Git whitespace checks passed.
- Screenshot: evidence/cashflow-bill-after-reload-390x844.png. Android and iOS interaction for this slice remain unverified.

M3 remains active. Next is savings goal and contribution persistence. Native reminder delivery belongs to a separate native capability slice.
