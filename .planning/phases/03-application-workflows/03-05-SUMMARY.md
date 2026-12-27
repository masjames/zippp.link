---
requirements-completed: [APP-05]
---

# Local preferences, coaching and well-being

Language, notification preference, optional coaching and fixed-choice well-being reflections are saved in each synthetic test workspace through the local API. Coaching opts in before showing the suggestion or accepting a choice. Settings explain that the local preference does not deliver alerts. Check-ins do not generate a score. The local service accepts only the predefined response values and leaves financial records unchanged.

## Verification

- Expo web at 390×844 saved the notification preference, enabled coaching, saved a Helpful choice and recorded a well-being reflection. Indonesian UI, coaching choice and check-in persisted after reload. Switching to test user B restored English, left its state unchanged and hid A's check-in.
- After restarting the API process, HTTP confirmed preferences and responses had persisted only in the correct workspace.
- HTTP tests covered malformed settings, coaching disabled, rejected arbitrary response text, idempotent replay after reopening SQLite, scoped reads and unchanged balances and transactions.
- Root tests 123/123 and Expo tests 22/22 passed. Both typechecks, Next.js build, Expo web development and production exports, plan validation and Git whitespace check passed.
- Screenshot: evidence/check-in-saved-390x844.png. New native device interaction remains unverified.

M3 remains active. Next is statement import with CSV/XLSX parsing, review and duplicate handling.
