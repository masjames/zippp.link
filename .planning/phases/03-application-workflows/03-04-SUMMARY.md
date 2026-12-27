---
requirements-completed: [APP-04]
---

# Local savings goals and contributions

Goal name and target changes persist through the local API. Partial updates preserve the other saved field and the linked savings account. Contributions use the selected everyday source account and the server's configured savings destination. They appear in Activity as transfers.

## Verification

- Expo web at 390×844 saved a Rp4,400,000 target without changing the ledger. An insufficient E-wallet balance was rejected without a write. A subsequent Rp15,000 contribution debited E-wallet and credited Savings with one transfer. The goal and balance persisted after browser reload and a full API process restart. Test user B's state stayed unchanged.
- HTTP tests covered input validation, source ownership, the configured savings destination, conservation of balances, retry after reopening SQLite, and transfer undo. The contribution left income and expense rows intact.
- Root tests 123/123 and Expo tests 22/22 passed. Root and Expo typechecks, Next.js build, Expo development and production web exports, GSD plan structure validation and Git whitespace checks passed.
- Evidence: evidence/savings-after-reload-390x844.png. Native device interaction for this slice remains unverified.

M3 remains active. Next is local persistence for settings, coaching choices and well-being check-ins.
