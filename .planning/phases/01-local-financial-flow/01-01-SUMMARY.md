# M1 local finance verification

## Implemented
- Expo development mode uses a loopback HTTP service and SQLite fixtures for manual entries and mock receipt review. Save, approve, discard and refresh use server state. Mock extraction never accepts a transaction.
- The same handler has development-only Next route adapters. The isolated launcher starts without loading Next or dotenv.
- The service binds each session to a test user and Space. Fixture writes and idempotency records commit together. The Expo client retains pending requests across restarts and retries the same operation key.
- The standard in-memory visual demo remains available. Other screen mutations await local API integration.

## Verified
- Browser, 390×844: recorded Rp12,500, reloaded and observed the entry, captured a mock receipt, corrected it to Rp93,000 and approved it. Home displayed Rp105,500 for the day. The Inbox emptied and switching to the second test user hid the first user's entries.
- Server process restart: test user A still had nine transactions, one approved Rp93,000 receipt and a Rp3,694,500 main bank balance. Test user B had seven seed transactions and no receipts. These values were read via HTTP before and after restart.
- Root suite 123 passed. Expo suite 22 passed. Root and Expo typechecks, Next production build, Expo web export and Git whitespace check passed.
- Real HTTP tests cover invalid and unauthorized writes, Space checks, duplicate approval, and a lost response recovered with the original key.
- Android emulator: saved a Rp17,500 manual expense. Capturing the Rp95,000 sample created a pending receipt and kept the transaction count and balance unchanged. I edited the amount to Rp95,001 and selected Approve as expense. Home showed Rp95,001 for the day, the Inbox emptied, and the API showed one additional transaction, revision 6, and a Rp3,581,999 main bank balance. Switching to test user B showed Rp0 for the day and no A records.
- Restarted the live local API after the native writes. Both test users retained their respective states. Retrying the emulator's approval with a new key returned the same revision, balances, and transactions.
- Opening a blank expense or income form now refreshes the default date. The prior device session crossed midnight and its old default date put the manual expense under Yesterday.
- Force-stopped Expo and relaunched it after the API and Metro restarts. The final Android bundle loaded Home for test user A with Rp95,001, the corrected receipt, and the manual expense. Opening a new expense showed the current device date, 22/11/2026.
- Android workflow evidence: evidence/android-approved-home.png and evidence/android-after-restart.png.
- Screenshot: evidence/browser-home-390x844.png. This is a workflow capture, not a reference comparison.

## Open
- The read-only software-renderer launch recovered the existing AVD. The local Android entry renders the demo directly. Development-bundle download and first render can take several minutes on this emulator.
- UI SDK, Brand v3 migration and screenshot parity comparisons are later milestones. Production mobile remains gated.
