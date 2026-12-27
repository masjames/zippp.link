---
requirements-completed: [DATA-07]
---

# Live Expo Web create and reconnect

The owner observed ZIPPP show Sheet ready and confirmed `[zippp] ZIPPP QA 20261123-061118` existed in the dedicated Google test account. The original localhost runner then failed to verify reopen and removed its temporary workspace. [The attempt record](04-05-ATTEMPT.md) preserves that distinction.

On 2026-11-23 the owner signed in once in the isolated held session. For live verification the agent ran Maestro 2.12.1 against Android Chrome on `emulator-5554` and localhost port 3000. The first open landed on **Choose a sheet**, not **Sheet connected**. Maestro selected the exact existing test workbook by name, then verified **Sheet connected**, the named workbook and **My spending** (exit 0). The checked-in flow opened a fresh `/rn/sheet?smoke=reopen` page and verified all three again (exit 0). No additional workbook was created; the localhost runner blocks creation. No Google cells or receipt files were changed.

This proves current Expo Web reconnection of the actual workbook in a fresh authenticated test session, then a reload within that session. It does not claim that the original scratch connection survived its teardown, nor does it verify native sign-in, all Sheets/Drive operations, iOS, or production. Browser artifacts were kept out of the repository. The owner-held session retains its original timeout and cleanup behavior.
