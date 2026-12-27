---
requirements-completed: [APP-08]
---

# Local mobile Welcome and Initial setup

New confirmed synthetic workspaces start on Welcome in the native local preview. A user can enter Home with the supplied sample accounts or add a sample Bank, Wallet, or Cash account in Initial setup. The form requires a name and an explicit whole opening balance of zero or more. Completion and any opening account are saved by the same authenticated operation. Opening an account does not create a transaction.

A workspace without the new field is treated as an existing workspace and opens on Home, as does a workspace that completed setup. Settings can replay Welcome and Initial setup, then return to Home without changing the ledger.

## Verification

- Maestro 2.12.1 passed the Android flow on a fresh isolated fixture. It exercised Welcome, Back, empty-form validation, a Rp1,234 sample cash account for user A, the supplied sample accounts for user B, returning to the already-completed workspace, and replaying Welcome from Settings. Both reached Home. The API confirmed revision 1 for each workspace, the account only for A, and seven unchanged sample transactions for each user.
- A second Android Maestro flow confirmed that the original local workspace, which has no completion field, still opens on Home after restoration.
- HTTP tests checked unauthorized access, invalid account data, same-key replay after a server restart, rejection of a second opening-account write, workspace isolation and preserved sample data. The updated recovery fixture also passed an HTTP smoke check with a dropped write response and a retry using the same key.
- Root tests passed 123/123. Expo tests passed 22/22. Both typechecks, the Next.js build, the Expo web production export, the GSD plan check and Git whitespace validation passed.
- Android evidence shows [Welcome](evidence/onboarding-welcome-android.png), [Initial setup](evidence/onboarding-initial-setup-android.png) and [Home after setup](evidence/onboarding-home-after-setup-android.png).

iOS runtime onboarding and authenticated Google onboarding remain open. The Android screenshots show functional verification at the emulator size. Visual comparisons at both target sizes are tracked in 03-09.
