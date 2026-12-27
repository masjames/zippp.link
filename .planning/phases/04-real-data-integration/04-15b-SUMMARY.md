# Every control in the one UI is a `src/ui` part

No bare `Pressable` or `TextInput` remains in `src/demo`. On Web every control is a UI SDK part,
so `window.zipppAgent.snapshot()` (dev builds) lists each screen's controls by label. Expense, for
example: amount and description inputs, the category radio group with its six options, the account
select, the date input and Save expense.

New and extended primitives (one props type, a native file, a UI SDK `.web.tsx`):
- `Tap`: designed cards, rows and icon buttons. `label` is the accessible name; native `Pressable`,
  web UI SDK `button` around the same RN content (layout keys stay on the button so cards keep
  their size). Lists of the same action get unique testIDs (`review-<id>`, `transaction-<id>`,
  `bill-<id>`, `pay-<id>`, `route-<screen>`, `tab-<tab>`, `back`, `header-settings`, `refresh`).
- `ChipGroup`: one choice from icon chips; native radios, web UI SDK `radio` group.
- `TextField` variants `underline` and `amount`, with optional `leading`/`trailing` icons.

Converted: Home cards, visibility toggles, record buttons, inbox notice, view all, transaction
rows; capture inbox button, shutter, choose photo, manual, sample; inbox capture and review;
plans add payment, bill rows, mark paid; shell sidebar, refresh, switch user, back, settings and
bottom tabs; store `row()` (pressable rows only; static rows stay a View) and transaction rows.
Expense save moved into the store (`saveExpense`, `changeExpenseDate`), so the screen is view only.
44 unused styles removed. The back button is now "Back to {screen}" (`demo.backTo`) instead of
the bare target title, which collided with the Home tab for agents.

## Evidence
- Expo tests 43/43, Expo typecheck, `tsc --noUnusedLocals` clean for `src/demo` and `src/ui`;
  Web export OK; root 184/184 and root tsc clean.
- `e2e/preview-screens.web.mjs` (now by testID, picks the Transport chip as a radio),
  `connected-ledger` and `connected-gate` pass.
- Android `connected-one-ui.android.yaml` 30/30 on a fresh Metro bundle; manual Android screenshot
  of the Expense screen matches the design with the real account preselected.
- Web screenshots of Home and Expense at 412 px match the design. A CSS specificity bug (double
  underline under the date) was found in the screenshot and fixed.

## Lessons recorded in `src/demo/README.md`
Run `node scripts/generate-copy.mjs` after wording edits before `npx expo start` (a missing key
throws and blanks the screen). Metro with `CI=1` does not watch files. Do not run two Expo web
servers plus Metro and the emulator together on this 4-core Mac (load average reached 49 and the
Maestro driver timed out).
