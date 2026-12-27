> Historical snapshot. Superseded for execution by `.planning/PROJECT.md` and
> `.planning/ROADMAP.md`. Standalone Kotlin has since been removed by owner
> direction, Expo preview recovered, and local HTTP integration is the active
> milestone. Earlier build/device evidence below remains historical.

# Zippp Development Phase Status

**Snapshot date:** 20 November 2026  
**Repository:** `zippp`  
**Branch:** `v2`  
**HEAD:** `0ad687f` (`origin/v2` points to the same commit)  
**Primary product context:** [`spec/themes/03-zippp-software-factory/zippp-context-for-claude.md`](spec/themes/03-zippp-software-factory/zippp-context-for-claude.md)

This is a point-in-time development report. It records both the repo roadmap phase and the local-first React Native design work requested in this conversation. It does not replace the product contracts in the context file.

The product context's own snapshot is dated 16 November 2026. This report adds later UI, Pen, and build/device evidence through 20 November without changing the product contracts.

## Executive status

The repo's next governed product phase is **ROAD-001 Phase 4: verify the receipt capture loop, FEAT-102 plus FEAT-115**. The code is built and native compilation passes. The authenticated device behavior check is still open. Production mobile remains disabled.

Alongside that roadmap, a local Expo and React Native demo is being used to build and inspect the requested 18-screen experience without Google sign-in, OCR, or server writes. It has seeded demo data and local interactions. Tamagui is integrated as the theme provider and shared primitive layer, but the entire screen set has not been migrated to Tamagui primitives or compared pixel by pixel.

The current work therefore has three distinct states:

1. **Native product work:** Phase 4 implementation is in verification. Compile passed; authenticated capture and review behavior on a device is not yet verified.
2. **Local visual demo:** useful for iterating on screen structure and local flows. Three of 18 screens are marked visually matched; the rest need comparison or evidence.
3. **Integration goal:** Google, OCR, and authenticated API behavior are not part of the local demo yet. They are a later wiring phase after local UX behavior is complete.

## Product direction and architecture

The repo's source of truth describes Zippp as a personal finance product with Web and Android clients. The Next.js app is the master portal and backend. Accepted receipt rows land in the user's Google Sheet. Android uses a server-issued scan ID, review confirmation, and an append API. The app must not silently accept or send unreviewed extraction results.

The current repo has two separate mobile implementations:

| Area | Current implementation | Status |
|---|---|---|
| Web and backend | Next.js App Router, TypeScript, Google OAuth and Sheets helpers, billing, Space APIs, and mobile APIs | Existing product implementation; specific API and account flows still have verification gates |
| Local visual client | Expo Router and React Native under `apps/expo-compat/` | 18-screen local demo exists; mock interactions use local demo state |
| Product Android client | Kotlin and Jetpack Compose under `android/` | First-class product client with sign-in, capture, review, and backend API code; device proof remains open |

The local Expo demo is **not yet the product Android client wired to the Next.js APIs**. The product Android implementation is currently Kotlin/Compose. This is the main architecture boundary to keep clear while continuing the user's larger React Native goal.

The Next.js local dummy preview is also separate from the Expo demo. The documented `ZIPPP_LOCAL_DUMMY_AUTH=1` preview is for UI inspection only. It does not create a server-authenticated user and blocks application APIs and capture actions. The Expo demo instead has its own seeded, in-memory mock state so local screens and flows can be explored without sign-in.

## Current roadmap phase

The repo's priority list in §19 of the product context is:

1. **Phase 4, FEAT-102 + FEAT-115:** verify the capture loop with native compilation and device behavior checks. Do not enable Production mobile.
2. **FEAT-118 S8:** collect Android phone screenshots against the Web reference. The repo notes that a real phone is needed.
3. **Phase 3 device proof:** verify Android sign-in and two-account Space behavior; reopen only if it fails.
4. **FEAT-117:** fair-use meter and Paddle checkout are built and in verification; Paddle cancel UI and legacy credit migration remain open.
5. **STORY-102:** Space device proof, which gates Production mobile enablement.
6. **FEAT-110:** Production mobile enablement only after STORY-102 passes.

The immediate repo task remains Phase 4 verification. The current UI parity work is useful supporting work, but it does not replace the Phase 4 device gate.

## React Native and local demo status

`apps/expo-compat/app/demo.tsx` contains an 18-screen local demo with seeded state. The screen inventory is Welcome, Initial setup, Home, Add expense, Capture receipt, Receipt Inbox, Review receipt, Record income, Activity, Transaction details, Spending details, Accounts and balances, Cash flow, Payment details, Savings goal, Coaching interaction, Settings, and Well-being check-in.

Local demo behavior implemented in code includes:

- Recording an expense or income against a demo account.
- Choosing categories and accounts, including the account modal on Add expense.
- Capturing a sample receipt into the local inbox, reviewing it, saving it for later, discarding it, or approving it.
- Updating demo spending after receipt approval and reducing the pending review count.
- Exploring activity, transaction details, spending, accounts, cash flow, bills, goals, coaching, settings, and check-in screens.
- Returning through the previous screen history when using Back.
- Masking This week and Everyday balance separately, with one eye control next to each amount.
- Showing terracotta icons for categorized Home spending and muted gray for uncategorized spending.
- Showing a visible Review action on each pending receipt in both the local demo and the connected inbox UI.

These are local demo interactions. They do not constitute verification of Google Sheets append, OCR extraction, OAuth, billing, or the authenticated Android APIs. Not all 18 screens have been independently tested on device.

### Tamagui and component system

Tamagui 3.x is installed (the package constraint is `^3.3.3`). The app root includes `TamaguiProvider`, `apps/expo-compat/tamagui.config.ts` defines the project color and radius tokens, and shared Tamagui components exist in `apps/expo-compat/src/design/components.tsx`. `ScreenFrame` and `PrimaryAction` are used in the demo.

The implementation is a mixed layer today: many screen layouts and controls in `demo.tsx` still use React Native `View`, `Text`, `Pressable`, `TextInput`, and `StyleSheet`. The Tamagui foundation is present, but the screen system is not yet consistently built from shared Tamagui primitives. Android's product client uses Jetpack Compose, not Tamagui.

User-visible copy is maintained in `spec/wording.txt` and generated for Expo. The last Expo typecheck generated 1,158 app strings from that file.

## Visual design and parity status

The visual source is the HTML prototype at [`ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html`](ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html), plus the warm Home screenshot supplied in the conversation and three logo references under `spec/`.

The comparison targets are 360 × 715 CSS pixels first, followed by 390 × 844 for responsive behavior. Current parity tracking is:

| Screen | Current state |
|---|---|
| Home | Marked matched at 360 × 715 and 390 × 844 against the supplied warm direction |
| Add expense | Marked matched at 360 × 715 after redesign; account selection uses a modal to keep Save in place |
| Capture receipt | Marked matched at 360 × 715 |
| Receipt Inbox | A Review button per pending item is verified; full visual parity remains pending |
| Other 14 screens | Visual parity remains pending |

So **3 of 18 screens are currently marked visually matched**. The Inbox interaction has a specific verified detail, but it is not counted as a full visual match. The parity tracker is [`apps/expo-compat/design/SCREEN-PARITY.md`](apps/expo-compat/design/SCREEN-PARITY.md).

The editable Pen visual board is [`ZIPPP-RN-Parity-warm-v4.pen`](apps/expo-compat/design/ZIPPP-RN-Parity-warm-v4.pen), with its image export at [`ZIPPP-RN-Parity-warm-v4.png`](apps/expo-compat/design/ZIPPP-RN-Parity-warm-v4.png). It shows the warm palette, the categorized Home spending icon treatment, and a Review button on each of two pending inbox rows. Its sample Home has no uncategorized row, so the gray state is implemented in the Expo code but not visible in that board.

The canonical [`ZIPPP-RN-Parity.pen`](apps/expo-compat/design/ZIPPP-RN-Parity.pen) is kept separately because it retains exact HTML image layers used by the comparison scripts. The generated Pen board is a visual reference, not proof that all Expo screens are pixel matched.

The current 19-token palette export is [`zippp-color-palette.html`](apps/expo-compat/design/zippp-color-palette.html). Its names and hex values were checked against `zipppColors` in `apps/expo-compat/tamagui.config.ts`. `action` and `terracotta` currently share `#ce714a`.

### Earlier visual evidence

On 18 November, the Expo debug build was installed and the local sample-receipt flow was exercised from Capture through Inbox Review and approval. The pending count returned to zero, and Home spending increased by the approved amount. The account selector opened as a modal while the Save action stayed in place. Screenshots from that run are in `apps/expo-compat/design/parity/` and are documented in the parity tracker.

That evidence is from the 18 November run. On 19 November, a fresh Expo dev-client launch showed a blank white canvas even though Metro reported `packager-status:running` and Android logged `Running "main"`. A UI hierarchy dump returned a null root. Therefore there is no fresh visual screenshot from that later launch, and the earlier screenshot should not be described as a current post-launch capture.

## Native Android and backend status

The native app under `android/` has Kotlin/Compose screens and API code for auth, CameraX capture, review, append, notification capture, and manual entry. The product context records:

- **FEAT-102:** review with template operations, editable line items, hard-flag blocking or acknowledgement, and correction telemetry is built in part; device behavior remains to be proven.
- **FEAT-115:** opt-in Notification Listener, a local prompt with Camera and Manual actions, settings, and manual entry through `POST /api/scan/manual` are built; device run remains open.
- **FEAT-113 / FEAT-114:** sign-in, device registry, and Space code is complete; on-device sign-in and two-account behavior remain open.
- **FEAT-118:** Android visual parity slices S1–S7 and S9 are recorded as built; S8 phone screenshots remain open.

On 19 November, `./gradlew :app:assembleSideloadDebug` succeeded. The sideload debug app was installed on the emulator and opened. Its Indonesian sign-in screen and 8-character pairing-code screen rendered. The emulator was signed out, so the authenticated capture, review, notification, and manual append behavior was not verified in that run. No production API was enabled or used.

Production mobile remains dark. The product context says not to enable `MOBILE_API_ENABLED` in Production until STORY-102 passes. Do not add Android billing or in-app purchase flows; payment remains Web-only under the current product rules.

## Verification record

Latest known validation results, recorded during the current work period:

| Command or check | Result |
|---|---|
| `npx tsc --noEmit` | Passed |
| `npm run typecheck` in `apps/expo-compat` | Passed; copy generator emitted 1,158 strings |
| `npm run build -- --webpack` | Passed, including route generation |
| `npm run build` using default Turbopack | Failed locally with `Operation not permitted` while Turbopack tried to bind a port during CSS/PostCSS work. The Webpack build succeeds as a fallback. |
| `./gradlew :app:assembleSideloadDebug` from `android/` | Passed; Gradle reported tasks up to date |
| Expo local capture and approval flow | Previously exercised on 18 November; not freshly re-run on 19 November because the dev-client screen was blank |
| Authenticated native capture and review flow | Not verified; emulator was signed out |
| Full root `npm test` suite | Not rerun for this snapshot. The context file records 117 passing tests on 16 November, before the later UI work. |

The palette export was also checked directly: all 19 token names and hex values match the current config.

## Worktree and change state

The branch is `v2` at `0ad687f`, which is also the current `origin/v2` commit. The worktree is not clean. It contains modified tracked files in the HTML prototype, Expo app and package config, generated wording, demo service, tests, and `spec/wording.txt`. It also contains untracked Expo Android and design scaffolding, Pen files and exports, parity screenshots and comparison assets, the Tamagui config and shared components, the installed `pen-design` skill copy, and the three logo PNG references.

No commit was made for this work. Keep staging narrow and use explicit path lists if committing. Do not stage the entire worktree.

## Open items and constraints

1. **Finish Phase 4 verification.** The native build is verified, but a signed-in device session is needed to exercise the capture and review loop, FEAT-102 flags and corrections, and FEAT-115 notification/manual paths. Keep the checks on Preview or local test infrastructure; Production mobile stays dark.
2. **Repair or re-establish Expo visual preview.** The latest emulator launch showed a blank canvas, while the earlier 18 November local demo run worked. Resolve that before treating new emulator captures as evidence.
3. **Complete screen parity.** Continue from the HTML reference one screen at a time. Keep the Home, Add expense, Capture receipt, and Inbox targets consistent in language, seed data, dimensions, and zoom. Do not mark remaining screens matched without comparison evidence.
4. **Collect FEAT-118 S8 evidence on a real phone.** The repo notes that a phone, rather than only the emulator, is required.
5. **Keep local demo and product API behavior separate.** Finish local UX with dummy data first as requested. Then wire auth, Google Sheets, OCR, and API behavior deliberately, preserving server-side authorization and the explicit review-before-send requirement.
6. **Resolve the implementation direction.** If Expo becomes the final Android client, it will need the product flows and Next.js API integration currently represented by the separate Kotlin app. Until that work is deliberately ported, the two implementations should not be described as one finished React Native product.

## Recommended next sequence

1. Restore a usable Expo demo preview and capture a fresh Home and Inbox image.
2. Continue visual parity on the next pending screen, keeping HTML and Expo at the same dimensions and state.
3. Separately complete the Phase 4 native device check using an authenticated test session. Do not turn on Production mobile.
4. Capture FEAT-118 S8 screenshots using a real phone.
5. Only after the local screen flows are stable, define and execute the React Native-to-Next.js integration slice for Google auth, Sheets, OCR, and API calls.

## Key files

- Product contracts and roadmap: `spec/themes/03-zippp-software-factory/zippp-context-for-claude.md`
- User-visible copy: `spec/wording.txt`
- Local 18-screen demo: `apps/expo-compat/app/demo.tsx`
- Demo state and local interactions: `apps/expo-compat/src/demo-api.ts`
- Expo design tokens: `apps/expo-compat/tamagui.config.ts`
- Shared design primitives: `apps/expo-compat/src/design/`
- Visual parity tracker and evidence index: `apps/expo-compat/design/SCREEN-PARITY.md`
- Warm Pen board and export: `apps/expo-compat/design/ZIPPP-RN-Parity-warm-v4.pen` and `.png`
- HTML design reference: `ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html`
- Native Android client: `android/`
- Standalone palette export: `apps/expo-compat/design/zippp-color-palette.html`
