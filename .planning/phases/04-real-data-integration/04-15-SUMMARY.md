# Split the one UI into screens over one store

`app/demo.tsx` (1444 lines) is now a 7-line route: `<DemoProvider><DemoShell/></DemoProvider>`.
Same `/demo` route, back-stack, copy, accessibility labels and behavior on Android and Web.

```
src/demo/store.tsx       532  state, effects, actions (useDemoController) + DemoProvider/useDemo
src/demo/shell.tsx       144  gate, status bar, header, sidebar, bottom tabs, <ActiveScreen/>
src/demo/model.ts         81  Screen list, titles, back targets, sample-data copy, money/date helpers
src/demo/styles.ts       210  StyleSheet
src/demo/screens/*.tsx  16-88 lines each, 18 files, no local state; index.ts maps Screen -> component
src/demo/README.md            which file to open for what
```

Decision: one route with a component split, not 18 expo-router routes. The back-stack, deep link
(`/rn/demo`), Maestro flows and Web e2e all depend on the single route, and the goal (cheap,
focused edits) is met by one file per screen. Real per-screen routes remain possible later.

Method: a generator (kept outside the repo) moved code mechanically: each `case` became a
component returning its JSX, every screen destructures only what it uses from `useDemo()`, and
imports were computed per file. `tsc --noUnusedLocals` over `src/demo` reports zero unused names.
Original kept at `~/zippp-demo-presplit-2026-11-24.tsx`.

One ordering fix while moving: the account fallback effect (04-20) now runs after the identity
reset effect, so a reset to the demo id `daily` can never win over real Sheet account ids.

## Evidence
- Expo typecheck clean; Expo tests 43/43; Web export OK; root tsc clean.
- New `e2e/preview-screens.web.mjs` (preview mode, port 8097): opens all 18 screens from the
  sidebar, checks each header, records an expense, returns Home; no page or console errors.
- `e2e/connected-ledger.web.mjs` and `e2e/connected-gate.web.mjs` pass (connected, 8096).
- Android `connected-one-ui.android.yaml` 29/29 steps on a fresh Metro bundle of the split
  build against the synthetic fixture: sign in, create Sheet, BCA 500000, expense, Rp42.000,
  disconnect. The flow was hardened, with no app change needed: `hideKeyboard` replaced by
  `pressKey: Enter` (hideKeyboard can send Back and leave Setup), browser waits raised for
  software rendering, and the Return tap made optional because the page may hand back by itself.

## Remaining (moved to 04-15b)
Custom designed controls still use raw RN: Expense amount/description/date `TextInput`s and
category chips, Home metric cards and record buttons, capture shutter, inbox/plans row buttons.
They need new `src/ui` primitives (native + UI SDK web variants) to become agent-addressable.
