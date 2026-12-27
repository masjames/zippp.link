---
requirements-completed: [APP-02]
---

# Transaction corrections and undo

Activity details now save corrections through the persistent local API. The server updates the old and new account balances together. Edits preserve transaction date and source identifiers. Existing rows start at version 0. A stale edit or undo is rejected if another request has already corrected the entry.

Undo asks for confirmation. It removes the active transaction and reverts its effect on account balances. Transfer reversal checks that the receiving account can return the full amount. For new receipt approvals, the approved receipt retains the original transaction ID and reviewed fields after edits and undo. Replaying the original approval cannot restore an undone expense. Existing receipts remain intact. Their transaction links are not inferred retroactively.

## Verification

- Expo browser at 390×844: approved a mock receipt for Rp82,000 on Main bank. Corrected it to Rp76,000 on E-wallet and saw the original debit restored and the new debit applied. Canceling undo preserved that state. Confirming undo restored both account balances and removed the expense from Activity.
- Reloading the browser and restarting the local API retained the approved receipt and the undone state. Replaying approval after restart left the ledger unchanged.
- HTTP tests cover stale versions, cross-user writes, replay after restart, insufficient funds for transfer undo, preserved receipt links, and balance effects.
- Root tests 123/123 and Expo tests 22/22. Both typechecks, Next.js build, Expo dev/static web exports, GSD plan validation and Git whitespace checks passed.
- Screenshot: evidence/undo-confirmation-390x844.png. Native device interaction for this slice remains unverified.

M3 remains active. Next is local persistence for cash flow settings and bill creation/payment.
