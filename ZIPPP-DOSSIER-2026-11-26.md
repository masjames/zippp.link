# ZIPPP — Complete Standalone Project Dossier

**Snapshot date:** 2026-11-26  
**Repository:** `github.com/masjames/zippp.link` (local: `/Users/mm/Dev/adit/zippp`)  
**Branch / HEAD:** `v2` at `0ad687f` (with substantial active, uncommitted owner work across the worktree)  
**Active Milestone:** **v7: First Release (Phase 7: Release Hardening)** — Plan `07-03` complete; **Plan `07-04` (Web Beta Safety & Preview Proof) is next**

---

## Executive Summary

1. **What ZIPPP Is:** A calm, privacy-first personal finance companion paired with a separate bilingual (EN/ID) marketing site (`zippp.link`). Its core promise is *"Understand your everyday money without the work of budgeting,"* answering three questions: **Where do I stand? What's coming? What useful action can I take next?** Architecturally, **one unified Expo + React Native + Tamagui + Vercel Labs UI SDK app** runs on both Web (`/rn`) and Android, backed by an existing **Next.js App Router API**, with **the user's own Google Sheet as the canonical financial ledger** and **the user's own Google Drive holding receipt photos**. ZIPPP deliberately holds no second authoritative financial database.
2. **What We've Done So Far:** Completed **M0 (GSD workflow adoption)**, **M1 (persistent local HTTP financial slice)**, **M2 (Brand v3 design tokens & UI SDK)**, **M3 (full 18-screen app workflows + CSV/XLSX import, 10/10 requirements audited)**, **M4 (real Google OAuth, connected 7-tab Sheet ledger, Drive receipt storage, Spaces & top-up unified into one UI, old Next `/app/**` and standalone Kotlin `android/` deleted, live Web + Android test-account passes, 14/14 requirements audited)**, **Post-M4 hardening (`07-01` Sheets efficiency/edit-safety, `07-02` security & accessibility review)**, **M5 Android native capabilities (`05-01` local bill reminders, camera permissions, manifest cleanup, batched emulator pass; iOS deferred)**, **M6 Marketing site rewrite (`06-01`–`06-03` aligned to personal finance, 307 redirects for retired business/competitor pages, memory-only PostHog)**, and **M7 Plan `07-03` (reproducible connected Web release candidate at `/rn` + aligned bilingual privacy/terms disclosures)**. Production remains dark (`ZIPPP_CONNECTED_LEDGER` unset, `MOBILE_API_ENABLED` off).
3. **What We're Going to Do Next:** Ship the existing connected app as fast and safely as possible in two decoupled channel gates: **invite-only Web beta first (`07-04`)**, then **signed Android beta on a physical phone (`07-05`)**, with **iOS deferred ("coming soon")**. Immediate engineering work in `07-04` closes four specific multi-instance/beta safety blockers (distributed ledger write coordination beyond an in-process map, fail-closed durable metadata and statement preview stores, account/Sheet-scoped Web pending command keys, and connected snapshot + statement preview invalidation on Sheet disconnect), followed by an owner-approved live HTTPS Preview smoke test and channel go/no-go checklist.

---

# PART 1: WHAT IS ZIPPP?

## 1.1 Product Identity, Core Promise & Strategic Evolution

ZIPPP has evolved through three distinct product chapters. Understanding this lineage explains why specific legacy code still exists in the repository:

| Era | Product Shape | Outcome / Current Status |
|---|---|---|
| **Chapter 1: WhatsApp Receipt Bot** | Send receipt photos via WhatsApp into Google Sheets for small businesses (kitchens, shops, sales recaps, reimbursements) on prepaid credits. | **Pivoted away & archived.** Low-ticket receipt scanning could not absorb Meta conversation fees and Twilio markups. Legacy `src/lib/wa/` and `/api/wa/*` remain dormant/off; do not extend. |
| **Chapter 2: Standalone Kotlin Android + Next.js Web ("Zippp Space" / Software Factory)** | A native Kotlin/Jetpack Compose Android app (`android/`) paired via 8-char codes to a Next.js Web dashboard (`src/app/app/**`), governed by a custom Go+React "Software Factory" (`tools/factory/`). | **Superseded by owner direction (2026-11-20 & 2026-11-23).** Standalone Kotlin `android/` was deleted; Next `/app/**` web app was deleted; Software Factory remains as a repo tool but no longer drives priorities. Backend APIs (auth, billing, spaces, Telegram, extraction) were retained. |
| **Chapter 3: Current Truth: Calm Personal Finance Companion (Unified Expo + GSD)** | One cohesive 18-screen Expo + React Native + Tamagui (+ UI SDK on Web) app for personal everyday money, backed by Next.js APIs and stored directly in the user's own Google Sheet & Drive, managed via GSD (`.planning/`). | **Active product heading into v7 First Release.** Marketing site (`zippp.link`) is maintained separately as a fast acquisition surface. |

### Core Product Definition
- **Brand promise:** *"Your best friend for financial well-being."*
- **Product promise:** *"Understand your everyday money without the work of budgeting."*
- **Target ICP:** Ordinary individuals managing everyday money (plus trusted "mates" in a shared Space; explicitly never labeled "family" in copy). Business receipt mills (restaurant inventory, sales recaps, employee reimbursement) are parked/retired from marketing.
- **Three core user flows:**
  1. **Motivation:** Encourage calm financial awareness without shame, anxiety, nagging notifications, or complex budget rules.
  2. **Get Data:** Low-friction entry via manual expense/income, receipt photographs saved to Drive with manual review, CSV/XLSX bank statement import with duplicate checks, and (deferred post-first-release) opt-in Android payment notification prompts.
  3. **Understand:** Clear answers on spent today, this week, everyday balance, account balances, upcoming bills/cash flow, savings goals, and optional well-being/coaching check-ins.
- **What ZIPPP is explicitly NOT:** Not an accounting system (Accurate/Jurnal/Xero), not an investment platform, not a complicated envelope budgeting app, not a chatbot-first UI, and not a bank-scraping app (Accessibility-service scraping is banned).

---

## 1.2 Two Distinct Products Sharing One Brand

ZIPPP enforces a clean separation between its two surfaces:

### A. The Marketing Website (`src/app/`, `src/components/landing/`)
- **Job:** Acquire, educate, and convert users via SEO, fast static/SSR rendering, clear positioning, privacy transparency, and bilingual support (`/` English international, `/id` Indonesian).
- **Behavior:** Fast (~82–200 KB, LCP < 0.7 s), memory-only PostHog analytics (no cookies or localStorage, respects DNT), no authenticated dashboard UI. Entry CTAs route through `/app` → `/rn/demo`.
- **Active public routes:** `/` and `/id` (master landing), `/for-expenses` and `/id/for-expenses` (personal spending), `/pricing` (and `/id/harga`), `/terms`, `/privacy`, `/refund`, `/contact`. Retired business persona pages (`/for-purchasing`, `/for-sales`, `/for-reimbursement`) and competitor pages (`/vs-*`) 307-redirect to home.

### B. The Private Finance Application (`apps/expo-compat/`, exported to `/rn` on Web & built natively for Android)
- **Job:** A calm, distraction-free personal money workspace with zero marketing banners or conversion clutter.
- **One unified UI (`apps/expo-compat/app/demo.tsx` + `src/demo/`):** One store (`useDemoController`), one shell (`DemoShell`), and 18 core screens + 2 connected-account screens (`spaces`, `join`):
  1. **Welcome** (`welcome`)
  2. **Initial setup** (`setup`)
  3. **Home** (`home`): Spent today, This week, Everyday balance (separate eye privacy masks), Record income/expense, Latest spending (terracotta icons for categorized, muted gray for uncategorized), View all
  4. **Add expense** (`expense`)
  5. **Capture receipt** (`receipt`)
  6. **Receipt Inbox** (`inbox`): per-receipt Review action
  7. **Review receipt** (`receiptReview`)
  8. **Record income** (`income`)
  9. **Activity** (`activity`): search, filters, CSV/XLSX statement import
  10. **Transaction details** (`transaction`): edit & explicit undo
  11. **Spending details** (`spending`): category totals & period drilldown
  12. **Accounts and balances** (`accounts`): everyday subtotal, add account, transfers
  13. **Cash flow** (`plans`): cycle start day, income/spending/upcoming bills, Mark paid
  14. **Payment details** (`bill`): create/edit unpaid bill, recurring/reminder toggles
  15. **Savings goal** (`goal`): target & internal contributions (does not distort spending/income)
  16. **Coaching interaction** (`coaching`): strictly opt-in, defaults off
  17. **Settings** (`settings`): language EN/ID, notifications/bill reminders, Space link, Web-only Top up, Disconnect Sheet, Sign out
  18. **Well-being check-in** (`wellbeing`): short reflection, no gamified score
  19. **Spaces** (`spaces`, connected-only) & **Space invite join** (`join`, connected-only)
- **Three runtime modes of the exact same app UI:**
  - **In-memory preview** (default when flags are off): seeded sample data for design/screenshots/smoke.
  - **Local persistent fixture mode** (`EXPO_PUBLIC_ZIPPP_LOCAL_API=1`): talks over loopback HTTP (`127.0.0.1:4318`) to a dev-only SQLite service with synthetic identities `test-a` / `test-b` and deterministic mock receipt capture.
  - **Connected mode** (`EXPO_PUBLIC_ZIPPP_CONNECTED=1`): talks to the Next.js backend (`/api/ledger`, `/api/ledger/setup`, `/api/ledger/statement`, `/api/receipts/file`, `/api/spaces`, `/api/auth/*`) backed by the signed-in user's real Google Sheet and Drive. Hides sample/mock controls and gates behind real Google sign-in and explicit Sheet setup.

---

## 1.3 Non-Negotiable Product, Security & Architecture Laws

1. **User-Owned Financial Truth (No Second Ledger):** The user's own Google Sheet is the sole canonical accepted financial ledger; the user's own Google Drive (`[zippp] receipts` via `drive.file` scope) stores receipt photos. ZIPPP's server stores only operational metadata (OAuth tokens, sessions, Sheet connection link, devices, Spaces, billing/credits, idempotency claims) and strictly **disposable**, user+Sheet-scoped caches with TTL and invalidation.
2. **Human Review Before Acceptance / Never Invent Values:** No AI/OCR extraction, receipt photo, or bank statement row may silently mutate balances or transactions. Unknown receipt fields stay blank until the user enters or confirms them. Deterministic receipt verification (`verifyReceipt()`) nulls/flags ungrounded values; hard flags block acceptance.
3. **Strict Data Boundary (Photo Path vs. Google Path):** Verified by `src/lib/data-boundary.test.ts`. `/api/extract` uses `mobile-auth.ts` (never Google-aware `request-user.ts`) and accepts only an `image` file; `/api/sheets/append` imports no AI modules. No Google token, Sheet ID, Sheet content, or Drive file ever reaches an AI provider.
4. **Formula-Injection Safety:** Connected ledger writes use Google Sheets `valueInputOption: "RAW"`, so `=1+1 Lunch` stays literal text and is never evaluated. Legacy `/api/sheets/append` sanitizes every text cell via `escapeSheetText()` before `USER_ENTERED` writes.
5. **Server Decides Money, Entitlements & Admin:** Billing, credits, fair-use quotas, and admin access (`ADMIN_EMAILS`, returning 404 to non-admins) are strictly server-enforced. **Checkout is Web-only (DEC-002):** zero native IAP, zero in-app purchase CTAs or pricing screens on Android.
6. **Single Source of Truth for Copy (`spec/wording.txt`):** Every user-visible string (1,446 generated Expo keys + full bilingual marketing/legal copy) lives in `spec/wording.txt` (EN + ID). No hardcoded UI strings, no em dashes, no hype words in product copy.
7. **Design System: ZIPPP Brand v3:** Warm neutral paper surfaces (`#FFFBF7`, `#F6F1E9`, `#E8DFD5`), forest green primary text (`#1F3529`) and capture canvas (`#1C3427`), olive-gray secondary text (`#62665B`), intentional terracotta accent/action (`#CE714A` / `#A64E2E` / `#783721`), sage balance surface (`#DCE3D2`), peach expense surface (`#FAE9DF`). Defined in `apps/expo-compat/tamagui.config.ts` and `src/design/brand-colors.ts`.
8. **Free-Tier-First Infrastructure Policy:** Prefer minimal services and verified free tiers (commercial eligibility, quotas, and limits checked against official docs before commitment); never silently turn on paid services or assume free means unlimited.
9. **Governance & Repo Hygiene:** GSD (`.planning/`) is the sole active execution workflow (executed sequentially inline by `pi` using `openai-codex/gpt-6.2-sol` at thinking `high`). Existing dirty work must be protected: **no automatic `git add`, commit, push, reset, clean, or tag** without explicit owner authorization. Production mobile (`MOBILE_API_ENABLED`) and connected ledger (`ZIPPP_CONNECTED_LEDGER`) stay dark until explicit go/no-go approval.

---

## 1.4 System Architecture & Key Code Map

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        MARKETING SITE (zippp.link)                      │
│  Next.js App Router (/, /id, /for-expenses, /pricing, /privacy, /terms) │
│  Copy: spec/wording.txt  |  Analytics: PostHog (memory-only, no cookie) │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ CTA -> /app -> 307 -> /rn/demo
┌───────────────────────────────────▼─────────────────────────────────────┐
│                     UNIFIED APPLICATION (One UI)                        │
│  apps/expo-compat/ (Expo SDK ~58, RN 0.88, Tamagui 3, expo-router)      │
│  ├── Shared Store & 20 Screens: src/demo/ (store, shell, screens/*)     │
│  ├── Cross-Platform Primitives: src/ui/ (Button, TextField, Choice,     │
│  │     SelectField, Tap, ChipGroup, CheckRow)                           │
│  │     • Native: React Native + Tamagui                                 │
│  │     • Web: Vercel Labs UI SDK (@ui-sdk/react) + dev agent bridge     │
│  ├── Web Export: static bundle copied to public/rn (same-origin cookie) │
│  └── Android Host: apps/expo-compat/android/ (SecureStore bearer token, │
│        expo-camera, expo-image-picker, expo-notifications, expo-sqlite) │
└───────────────────┬─────────────────────────────────┬───────────────────┘
                    │ HTTP (cookie on Web,            │ Dev-only loopback
                    │ Bearer JWT on Android)          │ 127.0.0.1:4318
┌───────────────────▼───────────────────────┐  ┌──────▼───────────────────┐
│        NEXT.JS BACKEND (src/app/api)      │  │ LOCAL FIXTURE SERVER     │
│  • Connected Ledger (ZIPPP_CONNECTED_     │  │ scripts/local-finance-   │
│    LEDGER=1):                             │  │ server.mjs + SQLite      │
│    - GET/POST /api/ledger                 │  │ (.data/local-finance/)   │
│    - GET/POST /api/ledger/setup           │  │ Shares pure reducer:     │
│    - POST     /api/ledger/statement       │  │ src/lib/ledger/commands  │
│  • Receipts: POST /api/receipts/file      │  └──────────────────────────┘
│  • Auth: Google OAuth (/api/auth/login,   │
│    callback, logout, me) + native browser │
│    handoff (/api/auth/native/[step]) +    │
│    mobile bearer JWT & device registry    │
│  • Spaces: /api/spaces/** (members,       │
│    hashed 7-day invites, shared assets)   │
│  • Web-Only Billing: /api/topup/**,       │
│    Kasera QRIS, Paddle, manual GoPay,     │
│    Upstash Redis atomic Lua credit ledger │
│  • Legacy/Secondary: /api/extract (OCR),  │
│    /api/sheets/{append,connect,disconnect}│
│    /api/telegram/{link,webhook}, /admin   │
└───────────────────┬───────────────────────┘
                    │
        ┌───────────┴───────────────┐
        ▼                           ▼
┌───────────────────────┐  ┌────────────────────────────────┐
│ USER'S GOOGLE ACCOUNT │  │ OPERATIONAL STORE (Upstash     │
│ • Google Sheets:      │  │ Redis / Blob / Encrypted KV)   │
│   7-tab ledger        │  │ • Sessions & encrypted OAuth   │
│   (Accounts, Bills,   │  │   tokens                       │
│    Transactions,      │  │ • Ledger connection metadata   │
│    Receipts, Settings,│  │ • Create-once claims (SET NX)  │
│    Journal,           │  │ • Disposable Sheet read cache  │
│    _zippp_ops [hid])  │  │   & 15-min statement previews  │
│ • Google Drive:       │  │ • Credits/billing ledger &     │
│   [zippp] receipts/   │  │   device/Space/Telegram state  │
└───────────────────────┘  └────────────────────────────────┘
```

### Connected Ledger Storage Design (`src/lib/ledger/`)
- **Pure shared reducer (`commands.ts`):** Identical deterministic financial rules run both the local SQLite fixture server and the connected Google Sheets API. Supports `onboarding.complete`, `account.create`, `account.transfer`, `transaction.create`, `transaction.edit`, `transaction.undo`, `bill.create`, `bill.edit`, `bill.pay`, `cashflow.cycle`, `goal.update`, `goal.contribute`, `receipt.photo` (connected only), `receipt.mock` (local only), `receipt.update`, `receipt.approve`, `receipt.discard`, `statement.import`, `settings.update`, `coaching.respond`, `wellbeing.checkin`, and `fixtures.reset` (local only). Enforces integer overflow checks, account ownership, balance checks, and optimistic version checks on transactions and bills.
- **7-tab Sheet schema (`sheet-format.ts`, template `zippp-ledger-v1`):**
  1. `Accounts` (`ID, Name, Kind, Balance`)
  2. `Transactions` (`ID, Date, Kind, Title, Category, Amount, Account ID, To account ID, Bill ID, Next bill ID, Receipt ID, Statement key, Version`)
  3. `Bills` (`ID, Title, Amount, Due, Recurring, Reminder, Paid, Recurring day, Version`)
  4. `Receipts` (`ID, Status, Title, Amount, Date, Account ID, Source, Photo, Transaction ID`)
  5. `Settings` (`Key, Value`: stores `revision`, `updatedAt`, `cycleDay`, `language`, `notifications`, `coaching`, `onboardingComplete`, `goal.*`)
  6. `Journal` (`Kind, Value`: well-being check-ins & coaching responses)
  7. `_zippp_ops` (hidden tab: last 500 `Key, Fingerprint, Entity, At` records for durable idempotency)
- **Fail-closed parsing:** Any corrupted/unparseable cell in the Sheet returns `LEDGER_UNREADABLE` with the exact `tab` and `row` instead of guessing financial figures.
- **Sheets efficiency & edit-safety (`google-io.ts`, added in `07-01`):** Uses Drive file `version` (`files.get?fields=version`) to reuse cached values (1h TTL, encrypted when remote) on unchanged loads, detects out-of-band manual Sheet edits between read and write (`LEDGER_CHANGED` 409), and writes only changed tabs via a single `RAW` `values:batchUpdate`.

---

# PART 2: WHAT WE'VE DONE SO FAR

## 2.1 Complete Milestone-by-Milestone Record

| Milestone / Phase | Scope & Major Deliverables | Requirements | Status & Verification Quality |
|---|---|---|---|
| **M0: Adopt GSD** | Installed GSD Core 1.22.0 locally (`.codex/` and `.pi/`, executor `pi` with `openai-codex/gpt-6.2-sol`), wrote `.planning/CHARTER.md`, reconciled `AGENTS.md`, `PROJECT.md`, `ROADMAP.md`, and `STATE.md`, and demoted Software Factory to non-authoritative history. | M0 | **Done.** |
| **M1: Local Financial Vertical Slice** (`01-01`) | Built dev-only loopback HTTP finance server (`scripts/local-finance-server.mjs`, `src/lib/local-finance/service.ts`) on `127.0.0.1:4318` backed by Node SQLite (`.data/local-finance/fixtures.sqlite`), gated by `NODE_ENV=development` + `ZIPPP_LOCAL_FINANCE=1` (404 on `VERCEL`/`CI`). Wired Expo (`local-finance-client.ts`, `use-local-finance.ts`) with idempotent operation keys, restart persistence, deterministic mock receipt capture/review/approval, and isolated `test-a` / `test-b` Spaces. | `LOCAL-01` to `LOCAL-06` (6/6) | **Done & verified** (HTTP tests + Android emulator journey). Synthetic only. |
| **M2: Brand v3 & UI SDK** (`02-01`) | Applied canonical Brand v3 color tokens (`tamagui.config.ts`, `brand-colors.ts`, `brand-v3.colors.json`) with legacy token compatibility and contrast checks. Verified Vercel Labs UI SDK (`@ui-sdk/core`, `@ui-sdk/react`) on Web account picker while preserving native bottom-sheet modal. | `BRAND-01`, `BRAND-02`, `UI-01` (3/3) | **Done & verified** at 360×715 and 390×844. |
| **M3: Application Workflows** (`03-01` to `03-10`) | Completed all 18 local app screens end-to-end over HTTP: accounts & transfers (`03-01`), transaction editing & undo with version checks (`03-02`), cash flow cycle & bill creation/payment with recurrence (`03-03`), savings goals & internal transfers (`03-04`), settings/coaching/well-being persistence (`03-05`), CSV/XLSX bank statement import with 15-min review & duplicate detection (`03-06`), navigation/loading/empty/error/offline/stale/pending-retry recovery (`03-07`), mobile Welcome & Initial setup (`03-08`), 36 paired viewport captures across all 18 screens (`03-09`), and editing unpaid scheduled payments without creating a transaction (`03-10`). Audited in `v3-MILESTONE-AUDIT.md`. | `APP-01` to `APP-10` (10/10) | **Done & audited** (`v3-MILESTONE-AUDIT.md`). 123/123 root tests, 23/23 Expo tests, 36/36 screen captures, Maestro Android recovery flows passed. Synthetic only. |
| **M4: Real Data Integration** (`04-01` to `04-24`) | **Major unification & real Google integration:** Verified Web OAuth callback (`04-01`, `04-02` live localhost) and code-free native Android sign-in via Chrome + verifier-bound one-time handoff (`04-11`, `04-20`, `04-24`). Built the **One UI** architecture: extracted shared `src/ui/` cross-platform primitives (`Button`, `TextField`, `Choice`, `SelectField`, `Tap`, `ChipGroup`, `CheckRow`: RN/Tamagui native, Vercel Labs UI SDK + dev agent bridge on Web) (`04-14`, `04-15b`), split the 1,444-line `demo.tsx` into 18 clean screen components + `store.tsx` + `shell.tsx` (`04-15`). Built the connected 7-tab Sheet ledger API (`/api/ledger`, `/api/ledger/setup`, `/api/ledger/statement`), Drive receipt uploads (`/api/receipts/file` into `[zippp] receipts` with SHA-256 byte-hash upload deduplication via `upload-once.ts`), disconnect (`/api/sheets/disconnect`), and durable create-once workbook claims (Upstash `SET NX`, fail-closed in production without store) (`04-13`, `04-16`, `04-17`, `04-22`, `04-23`). Ported Spaces (`spaces`, `join`) into the one UI and restyled Web-only Top-up (`app/topup*.tsx`) with `src/ui` (`04-18`, `04-21`). Backed up (`~/zippp-ui-backup-2026-11-23.tgz`) and deleted redundant Next `/app/**` pages/components and old duplicate Expo screens; added redirects in `next.config.ts` (`04-19`). **Live Google test-account proof** on both Expo Web (`04-20`) and native Android (`04-20`, `04-24`): real OAuth consent, live workbook creation (`[zippp] My money`, `[zippp] Android create`), RAW expense write (`=1+1 Lunch` preserved literally), reload read-back, Drive photo upload to `[zippp] receipts`, attach existing workbook, and clean disconnect without deleting Google files. | `DATA-01` to `DATA-14` (14/14; `DATA-02` scoped to personal Sheet ledger by owner decision 2026-11-24) | **Done & audited** (`v4-MILESTONE-AUDIT.md`). 188/188 root tests, 45/45 Expo tests, live Web & Android test-account runs passed. Development/test account only; not release build. |
| **Post-M4 Priority 1: Sheets Efficiency & Edit Safety** (`07-01`) | Upgraded `src/lib/ledger/google-io.ts` to use Drive `version` for 1-hour disposable caching, detect out-of-band manual Sheet edits between read and write (`LEDGER_CHANGED` 409), and write only modified tabs in `batchUpdate`. | M7 prerequisite | **Done & unit-tested** (4 new tests in `google-io.test.mjs`; Drive `version` call still needs one live observation). |
| **Post-M4 Priority 2: Security & Accessibility Review** (`07-02`) | Audited M4 additions (SameSite=Lax cookies, server-side user resolution, input caps, strict CSP on native return page, encrypted remote cache/previews, dev-only bridge gating). Fixed body-size pre-check (`content-length` 413) on `/api/ledger` and `/api/ledger/statement`. Added `e2e/a11y.web.mjs` sweeping all 18 screens; fixed 4 undersized touch targets (<24 px → 32 px minimum). | M7 prerequisite | **Done.** Root 192/192, a11y & preview sweeps pass. |
| **Post-M4 Priority 3: M5 Native Capabilities** (`05-01`) | Added local-only Android payment reminders via `expo-notifications` (`bill-reminders.ts`, `notifications.ts`: 09:00 day-before/due-day scheduling, Android 13+ permission states, Open settings recovery, no server push). Added permanently-denied camera permission guidance (`cameraBlocked` + Open settings). Cleaned Android manifest (`RECORD_AUDIO` removed, `SYSTEM_ALERT_WINDOW` debug-only). Ran batched Android emulator pass (`m5-setup`, `m5-reminders` verified in AlarmManager, `m5-space`, `m5-statement`, `m5-camera`). | `NATIVE-01` to `NATIVE-04` (4/4); `NATIVE-05` (iOS) **deferred** | **Done on Android emulator** (47/47 Expo tests). Physical device, real 09:00 alarm firing, reboot persistence, and release-manifest push-permission stripping remain for `07-05`. |
| **Post-M4 Priority 4: M6 Marketing Site** (`06-01`, `06-02`, `06-03`) | Audited performance/a11y/SEO (`06-01`), removed 35 em dashes from `spec/wording.txt`, fixed footer target sizes, drafted positioning (`06-02`), and rewrote landing per owner decisions (`06-03`): Hero A (*"See your money clearly, without the work of budgeting."*), real Home screenshots (`public/landing/app-en.png`, `app-id.png`), new `PersonalFeatures` section, rewritten FAQ/SEO/JSON-LD, `/for-expenses` rewritten for personal spending, business & `/vs-*` pages 307-redirected home, PostHog switched to `persistence: "memory"` + `respect_dnt: true`. | M6 | **Done & verified** in isolated production build (LCP < 0.7 s, zero a11y errors, 192/192 root tests). Pricing page still retains legacy receipt-credit copy pending pricing owner review. |
| **M7 Plan `07-03`: Connected Web Release Candidate** | Built reproducible `npm run build:connected-web` (`scripts/copy-expo-web.mjs --connected` exports fresh connected Expo Web to temp dir → copies cleanly to `public/rn` → builds Next 104/104 pages). Aligned EN/ID privacy, terms, and pricing disclosures in `spec/wording.txt` to actual first-release behavior (Sheet row access, Drive photos, temporary cache, manual review, unlink vs. sign-out vs. deletion, no iOS/Android availability claim). Completed provider preflight review (Google OAuth verification/User Data Policy, Vercel commercial terms, Upstash 500k free commands/mo, Sheets 300 req/min project & 60/min user limits). | `SHIP-01` (1/4 in v7) | **Done & verified locally** (`07-03-SUMMARY.md`). Clean connected Web build, real signed-out gate check (`/app` → `/rn/demo` → 401 → Google sign-in button, zero demo fallback), `connected-gate.web.mjs` green, 192/192 root tests, 47/47 Expo tests, both typechecks clean. |

---

## 2.2 Latest Verification Baseline (2026-11-25)

| Gate | Latest Recorded Result | Scope / Caveat |
|---|---|---|
| Root unit & API test suite (`CI=1 npm test`) | **192 / 192 passing** | Automated unit/route tests with provider stand-ins |
| Expo unit test suite (`CI=1 npm test --prefix apps/expo-compat`) | **47 / 47 passing** | Domain, client retry, upload-once, bill reminders, receipt flow |
| Root TypeScript (`tsc --noEmit`) | **Clean (exit 0)** | All root source files |
| Expo TypeScript (`npm run typecheck --prefix apps/expo-compat`) | **Clean (exit 0)** | Regenerated 1,446 strings byte-identical to working copy |
| Connected Web production build (`npm run build:connected-web`) | **Exit 0** (10 Expo routes + 104/104 Next pages) | Verified in isolated clean scratch copy; existing Next middleware deprecation warning remains |
| Web E2E (`connected-gate`, `connected-ledger`, `preview-screens`, `spaces`, `statement`, `topup`, `a11y`) | **All passing** | Mocked/stand-in APIs against real reducer & production Next start |
| Android Maestro flows (`connected-one-ui`, `photo-retry`, `m5-*`, `workspace-recovery`) | **Passing on emulator-5554** | Debug dev-client on emulator; not signed release APK on physical hardware |
| Live Google test-account runs (`04-20`, `04-24`) | **Passed on localhost** (Web + Android) | Create, RAW write, reload, attach, Drive photo upload, disconnect on dedicated test account |
| **Live HTTPS Preview, Physical Android Release APK, Production** | **NOT YET VERIFIED** | Explicitly gated by `07-04` and `07-05` |

---

## 2.3 Current Worktree & Asset State

- **Git status:** Branch `v2` at `0ad687f` has an extensive, deliberately uncommitted dirty worktree containing all M0–M7 work:
  - **Deleted (owner-authorized):** Root standalone Kotlin `android/` directory (43 files), legacy Next `/app/**` pages and exclusive `src/components/app/*` UI, old Expo duplicate routes (`capture.tsx`, `inbox.tsx`, `settings.tsx`, `sheet.tsx`, `PreviewShell.tsx`). Backups exist outside the repo in `~/zippp-*-backup-*.tgz`.
  - **Added (untracked):** `.planning/` (full GSD history), `.pi/` & `.codex/` GSD setup, `apps/expo-compat/android/` (required Expo native host), `apps/expo-compat/src/{demo,ui,design}/`, `apps/expo-compat/{e2e,.maestro}/`, `src/lib/ledger/`, `src/lib/local-finance/`, `src/app/api/{ledger,local-finance,receipts,auth/native,sheets/disconnect}/`, `public/landing/app-{en,id}.png`, `scripts/local-finance-server.mjs`, `scripts/oauth-smoke-local.sh`.
  - **Modified:** `AGENTS.md`, `package.json`, `next.config.ts`, `spec/wording.txt`, `src/components/landing/*`, `src/lib/google/*`, `src/app/api/*`, `apps/expo-compat/*`.
- **Important warning:** Because none of this work is committed yet, there is local data-loss risk until the owner chooses to stage and commit it explicitly. Agents must **never** auto-stage, commit, reset, or run `git add -A`.

---

# PART 3: WHAT WE'RE GOING TO DO WITH ZIPPP

## 3.1 Immediate Goal: v7 First Release (Two-Channel Rollout)

The owner's direction is clear: **ship the existing connected personal-finance app as fast and safely as possible without waiting for iOS and without redesigning the 18 screens.**

The launch sequence decouples channels so Web is never blocked by Android, and neither waits on iOS:

```text
[DONE] 07-03: Local Connected Web Candidate (/rn + disclosures + preflight)
         │
         ▼
[NEXT] 07-04: Web Beta Safety Hardening ──► Owner Preview Checkpoint ──► Live HTTPS Preview Proof & Web Go/No-Go
         │                                                                       │
         │                                                                       ▼
         │                                                           Invite-Only Web Beta
         │                                                           (then Public Web after
         │                                                            OAuth/plan/quota sign-off)
         ▼
[THEN] 07-05: Android Preview Handoff ──► Owner Channel/Signing Decision ──► Physical-Phone Signed APK Proof & Android Go/No-Go
                                                                                 │
                                                                                 ▼
                                                                     Controlled APK or Play Beta
                                                                     (Production mobile stays dark
                                                                      until separate authorization)
```

---

## 3.2 Next Immediate Plan: `07-04` — Web Beta Safety & Live Preview Proof (`SHIP-02`, `SHIP-04`)

Plan `07-04` has **three sequential steps** (starting locally right now, then pausing for owner approval before live Preview writes):

### Step 1 (Local Engineering — Ready to Execute Now): Close 4 Specific Release Blockers
Direct inspection of the live codebase confirms the exact gaps `07-04` must fix and test with multi-instance stand-ins before touching Preview:

1. **Multi-instance distributed write safety (`src/lib/ledger/connected.ts`, `google-io.ts`):**
   - *Current gap:* `withLock()` in `connected.ts` is an in-process `Map<string, Promise<unknown>>`. On a multi-instance serverless host (like Vercel), two concurrent requests hitting different instances can race on the same workbook, and Drive `version` checks are not an atomic compare-and-swap.
   - *Action:* Add distributed per-user/workbook write coordination via the existing durable Upstash Redis store (or enforce a single-writer topology), prove two handler instances sharing one workbook under concurrent updates, same-key replay after a lost reply, changed workbook (`LEDGER_CHANGED`), and storage unavailable. Document the exact supported manual-edit boundary if Google Sheets cannot atomically prevent simultaneous manual edits.
2. **Fail-closed durable metadata & multi-instance statement reviews (`connection-store.ts`, `statement-preview.ts`, `ledger-cache.ts`):**
   - *Current gap:* `connection-store.ts` falls back to local filesystem `.data/` if `remoteTextStore()` is absent, and `disposableStore()` silently falls back to `memoryStore` if Upstash/encryption is missing, breaking multi-instance statement review handoffs.
   - *Action:* Verify storage and encryption fail closed in deployed connected mode with zero filesystem fallback for durable metadata and no memory-only fallback for multi-instance statement previews.
3. **Account- and Sheet-scoped Web pending command retries (`connected-session.web.ts`, `local-finance-client.ts`, `use-local-finance.ts`, `demo/store.tsx`):**
   - *Current gap:* `CONNECTED_SESSION_KEY` on Web is a single shared constant `"web-cookie"`, so pending commands in `localStorage` share one namespace across accounts/workbooks.
   - *Action:* Scope pending retries by authenticated account + connected Sheet ID, and clear/invalidate stale queued work on sign-out, account switch, or Sheet switch so one account's pending command can never leak or replay into another's Sheet.
4. **Complete cache & preview invalidation on unlink (`src/lib/google/disconnect.ts`):**
   - *Current gap:* `disconnectSheet()` currently calls `invalidateLedgerCache()` (legacy key `ledger:v1:...`), but does **not** delete the connected Sheet snapshot cache (`ledger-values:v1:...` in `google-io.ts`) or pending statement preview (`statement:v1:...` in `statement-preview.ts`) for the unlinked `spreadsheetId`.
   - *Action:* Invalidate both the connected ledger values cache and statement preview for the unlinked Sheet while leaving legacy behavior and other users untouched.

### Step 2 (Owner Checkpoint — Blocking Human Gate): Approve Live HTTPS Preview
- Owner already reported **Google OAuth and Upstash are ready** (2026-11-25); reuse them without redoing setup.
- Owner confirms: isolated HTTPS Preview URL, access restrictions (cohort-only, no public CTA), matching `/api/auth/callback` & OAuth test-user access, durable Upstash + `TOKEN_ENCRYPTION_KEY`, and spend/quota limits. No credentials shared in chat.

### Step 3 (Live Preview Verification & Go/No-Go Record)
- Run the complete real Web journey on Preview with dedicated test account(s): sign in → create/attach Sheet → create account → record money → reload & verify RAW Sheet values → upload disposable receipt to Drive (prove zero spend before approval) → enter missing details & approve once → import small CSV/XLSX statement & verify duplicate detection → test stale/unavailable recovery → sign out, reconnect, unlink (confirm Google files/rows survive) → test unauthorized user isolation.
- Drill the **per-channel shutoff** (disable pilot/ledger writes cleanly without deleting user data), verify rollback to last known-good artifact, document support/deletion paths and provider monitoring signals, run a11y smoke, and write `.planning/phases/07-release-hardening/07-RELEASE-CHECKLIST.md` with **separate Invite-Only Web vs. Public Web go/no-go** verdicts.
- **Public Web additional gates:** Requires Google OAuth verification for the actual `spreadsheets` + `drive.file` + email scopes on the production domain, verified commercial hosting eligibility (note: Vercel Hobby forbids commercial SaaS use), Upstash/Sheets quota checks, and separate owner sign-off.

---

## 3.3 Subsequent Plan: `07-05` — Signed Android Beta Candidate (`SHIP-03`, `SHIP-04`)

Runs only after `07-04` (and does not delay the Web beta):

1. **Preview-only native integration (`connected-session.ts`, `native-oauth.ts`, `connect-gate.tsx`, `api/auth/native/[step]`):**
   - Currently `connected-session.ts` hardcodes `http://127.0.0.1:4320/api/ledger` and `native-oauth.ts` stores tickets on local disk (`ZIPPP_DATA_DIR`) restricted to `NODE_ENV=development` + localhost.
   - Build a separately-gated HTTPS Preview native handoff backed by the durable Upstash store (expiring, verifier-bound, atomically single-use across instances), pinned to one HTTPS Preview origin: never accepting arbitrary redirect origins, never falling back to loopback, never putting tokens in URLs, never shipping an embedded Vercel Preview bypass secret in the APK, and failing closed in Production even if misconfigured.
2. **Owner decision checkpoint:**
   - Choose **final Android package ID** (currently placeholder `com.anonymous.zipppexpocompat`), **owner-controlled signing**, and **distribution channel**:
     - *Option A:* **Controlled signed APK beta** (faster for invited phones; manual updates; doesn't prove Play readiness).
     - *Option B:* **Google Play testing track** (proves real store/update path; requires Play target API, Data safety, account deletion URL, and Play testing-track rules).
3. **Physical-phone release proof:**
   - Build signed, non-debuggable release binary (`apps/expo-compat/android/app/build.gradle`), strip unused dev/push/badge permissions (including unused Firebase push permissions pulled in by `expo-notifications`) from the merged release manifest, and test on a **real physical Android phone** (no Metro, no ADB reverse, no localhost): OAuth consent & browser return, Sheet create/attach, expense + reload, camera/gallery receipt & review, sign-out/revoke, permission-denied recovery, and (if offered) real bill-reminder firing & cancellation.
   - Record Android go/no-go independently in `07-RELEASE-CHECKLIST.md`. Production mobile stays disabled unless separately authorized.

---

## 3.4 Known Technical Debt, Open Bugs & Risks to Keep in Sight

| Category | Item | Impact & When to Address |
|---|---|---|
| **M7 Web Blocker (`07-04`)** | In-process write lock (`connected.ts`), shared Web `"web-cookie"` pending key, `disconnectSheet` missing connected cache/preview invalidation, filesystem/memory fallbacks in deployed mode. | **Blocking `07-04` Web beta.** Fixed in `07-04` Task 1. |
| **M7 Android Blocker (`07-05`)** | Hardcoded loopback URL (`127.0.0.1:4320`), filesystem-only native OAuth tickets, placeholder package `com.anonymous.zipppexpocompat`, debug signing, extra permissions from `expo-notifications`. | **Blocking `07-05` Android beta.** Fixed in `07-05`. |
| **Billing Edge Case (Verified in code)** | `src/lib/billing/ledger.ts` `refundScan()` deletes `bill:idem:scan:${scanId}` (without `userId`), whereas `/api/sheets/append` spends with `scan:${userId}:${scanId}`. A failed append followed by retry can strand the user with `409 SCAN_ALREADY_SENT`. Also `/api/billing/subscribe` and `/api/billing/balance` do not yet reject/trim mobile bearer tokens (DEC-002 gap). | Must fix before enabling real paid receipt-extraction credits or production mobile. Not hit by manual-review beta. |
| **Scale / Quota Watchlist** | `Transactions` tab grows unbounded and rewrites the whole tab on every expense (`google-io.ts`). Google Sheets default limits are 300 req/min/project and 60 req/min/user; Upstash free tier is 500k commands/month. | Measure during `07-04` beta; design archival/month-tabbing or incremental appends if growth warrants. |
| **Commercial Hosting & OAuth Policy** | Vercel Hobby prohibits commercial SaaS use; Google `spreadsheets` + `drive.file` scopes require Google App Verification for broad public users; Play Store compliance for web-only billing (DEC-002) is a strategy, not a legal guarantee. | Mandatory check before Public Web / Play launch (`SHIP-04`). |
| **Marketing / Copy Residue** | `/pricing` still describes legacy receipt-reading credits (billing unchanged); `/for-expenses` hero animation still shows receipt rows landing in a Sheet. | Owner pricing review before public launch. |
| **Code Hygiene Residue** | Unused `apps/expo-compat/src/design/AccountSelect(.web).tsx`; dormant legacy `src/lib/wa/`, `scripts/gen-android-strings.mjs`, old `zippp-progress.html` (frozen at 2026-11-22 M3); one orphan JPEG in the test account's Drive; Next middleware deprecation warning; large uncommitted dirty worktree. | Clean up opportunistically after owner approves a commit strategy. |

---

## 3.5 Explicitly Deferred Until After First Release

To keep the first release fast, honest, and verifiable, the following are deliberately **out of v7 scope** (do not advertise or build during M7):

1. **iOS App (`NATIVE-05`):** Deferred as *"coming soon"* with no promised date (needs Xcode or approved EAS build pipeline + Apple Developer/App Store review).
2. **Android Payment-Notification Capture (DEC-004):** Distinct from local bill reminders (which are built); requires a custom Expo native module / config plugin wrapping `NotificationListenerService` so it survives `expo prebuild`.
3. **Shared Space Financial Ledger:** Current connected ledger is personal-only (`spaceId: "personal"`). Shared Space memberships and non-ledger assets/goals remain on the ZIPPP server (`space-store`) for now and will be reconciled with the Sheets architecture later.
4. **Automated Paid AI/OCR Extraction Expansion & Billing Rewrite (DEC-006):** No new OCR wiring into the connected personal-finance flow (connected receipts are Drive photo + manual review), no subscription pricing rewrite (prices in `billing/config.ts` remain `OWNER TO SET`), and no native billing.
5. **Rev 2 Sheet Layout Enhancements (FEAT-103/104):** Monthly tabs, Summary tab, and daily formula blocks from the old business-template era remain unbuilt and superseded by the 7-tab personal ledger (`zippp-ledger-v1`).
6. **Full Pixel-by-Pixel Visual Parity Across All 18 Screens:** Viewport comparisons (36/36) passed in M3 with minor documented deviations in `SCREEN-PARITY.md`; polishing every minor deviation is deferred.
7. **Infrastructure Migrations:** No premature migration to Cloudflare Workers/D1, Neon, or Firebase while the existing Next.js + Upstash setup satisfies beta needs.
