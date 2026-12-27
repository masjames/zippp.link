# Spaces and top-up in the one UI; photo retry proven on device

## Space join/invite moved into the one UI
- New screens `spaces` (Settings → Space, connected mode) and `join` in `src/demo/screens`, state in
  `src/demo/use-spaces.ts`, API in `src/space-client.ts` (Web cookie, native bearer via
  connected-session; `/api/spaces` already accepts the bearer through `requestUser`).
- Behavior ported 1:1: list, create, members, shared assets/goals (add, edit, archive), invite link
  and email, remove member, leave. Changes: native now confirms remove/leave with an alert (it
  removed without asking before); amounts use Rp formatting; selection is a tint, not a glyph.
- `/api/spaces/[spaceId]` GET adds `viewer_user_id` (the caller, already listed among members) so
  bearer clients can mark "you". Contract doc updated.
- Invite links `/rn/join?code=…` redirect to `/demo?join=…`; the sign-in gate keeps the code
  through Google sign-in (`next=/rn/demo?join=…`, checked by `safeNextPath`). `app/space.tsx` and
  `app/join.tsx` are now redirects; originals in `~/zippp-space-join-backup-2026-11-24.tgz`.
- `e2e/spaces.web.mjs` (stateful in-memory Spaces + real ledger reducer) passes: create, member
  "(You)", add asset, invite link, open `?join=JOIN1`, join, open Space list. It caught a real bug
  (clearing the code after joining replaced the success card); fixed.
- Not verified on Android: the synthetic fixture has no Space endpoints.

## Top-up restyled (billing logic unchanged)
- `app/topup.tsx`, `app/topup/order/[id].tsx`, `app/topup/qris/[id].tsx` keep every request,
  validation, polling and Paddle/QRIS/GoPay path; only markup changed to `PageShell` (Brand v3
  header with "Back to Home") and `src/ui` parts (`Choice` presets, `TextField`, `Button`).
- `PreviewShell` (old colors, five links all to /demo) deleted; backup
  `~/zippp-topup-presplit-2026-11-24.tgz`. `SignInCard` now returns to the same page.
- Copy: `app.qris.backSnap` said "Back to Snap" (old product name); now "Back to Home" /
  "Kembali ke Beranda".
- `e2e/topup.web.mjs` passes with every `/api/auth` and `/api/topup` call intercepted (no provider,
  no ledger): presets, custom amount, credits, QRIS create body `{ amountIdr: 50000 }`, status page
  pending → paid, GoPay order page, back to the app.

## Photo retry: device proof found the first fix did not work
- The Android photo picker returns no `assetId` and a new re-encoded file per pick, so the
  `assetId ?? uri` key never matched (device run counted 2 uploads).
- Now keyed by SHA-256 of the photo bytes (`src/photo-key.ts` with expo-crypto, `.web.ts` with
  `crypto.subtle`), so Web retries are covered too. Device run: same key both picks, fixture
  `uploads: 1`, one Receipts row. `.maestro/network/photo-retry.android.yaml` passes.
- Fixture additions: `AUTO_APPROVE=1` (approve when the page opens; Chrome is unreliable on this
  emulator) and an optional picker "Select" step in the flow.

## Evidence
Root 184/184, root tsc clean; Expo 45/45, typecheck and `--noUnusedLocals` clean; Web export OK.
Web e2e: preview-screens, connected-ledger, connected-gate, spaces, topup all pass.
Android (emulator-5554, `-gpu host`, 3 vCPU): photo-retry passes; connected-one-ui 30/30.

## Emulator notes (also in `.maestro/README.md`)
`-qemu -smp 3` is required (the emulator forces 1 vCPU on this 4-core Mac, `-cores` is ignored).
Read-only boots redo Google first-boot work and lose app compilation: wait for guest load < 4,
disable `com.google.android.as` and Messages for the session, and run
`cmd package compile -m speed -f com.anonymous.zipppexpocompat`. The first app launch after a
Metro restart can freeze while loading the bundle; launch once more. Start Metro and fixtures
detached (`setsid`) so stopping a command does not kill them.
