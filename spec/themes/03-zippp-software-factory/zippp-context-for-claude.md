# zippp — Single-File Context for Claude and Pi

**Owner direction, 2026-11-20 (supersedes older client status below):**
The standalone Kotlin `android/` project has been deleted at the owner's explicit
request. Expo + React Native + Tamagui under `apps/expo-compat/` is the application
to finish. Its generated Android host remains required for native Expo builds.
Build and verify the app against a real local HTTP API first, using local test
identities/data and mocked receipt extraction. A Preview account is not required
for this milestone. The existing `/demo` route uses in-memory state; that alone
does not complete the local HTTP API requirement. Older Kotlin implementation
and device-verification sections below are historical evidence, not current
execution instructions. The current sequence and acceptance gates live in `.planning/ROADMAP.md`.

The eventual financial source of truth remains the user's Google Sheets, with
receipt files in the user's Google Drive. Local fixture storage is development
test data only, never a second production ledger. Production mobile stays dark.
The marketing landing and the private finance app remain separate experiences.

The synthetic local Expo Activity screen supports reviewed CSV/XLSX statement
imports. The local template has a `date` (ISO date), `description`, and signed
whole-IDR `amount` column, with optional `category` and `currency` (IDR).
The first XLSX sheet is used. Normalized review rows expire after 15 minutes
and are removed on the next authenticated fixture API request. Each review is
scoped to the test identity and Space. The uploaded file is discarded after
parsing. Balance changes require explicit confirmation of selected valid
rows. The API skips exact matches by account, date, direction, amount, and
normalized description, then rechecks selected rows atomically at confirmation.
Undoing an imported row allows it to be imported again. This contract is for
the local fixture API. The future Google Sheets flow must implement its own
review persistence, ownership, and duplicate guarantees.

In the synthetic Expo workspace, an upcoming payment opens a prefilled form.
Saving edits changes the existing unpaid bill and the total of upcoming bills.
Only confirming Mark paid records an expense and changes an account balance.
Edits check the bill version in the authenticated Space and reject paid bills.
An unchanged legacy date without a year is kept. Starting a monthly repeat
requires a full date, and changing the date changes the next month's due day.
Undo keeps an edited next occurrence and reopens the earlier occurrence as a
one-time bill, so re-recording the payment does not duplicate the schedule.

Use local Maestro flows under `apps/expo-compat/.maestro/` for native Expo UI
verification. Run tests against synthetic workspaces and keep financial
invariants covered by local HTTP tests.

The local Expo workspace shows a last-checked time after a confirmed snapshot
read or write. On connection failure it retains that snapshot with an
out-of-date warning. A cold workspace displays a recovery action until it has
confirmed data. A write with unknown delivery keeps its original operation key
and remains pending until the server confirms it. Switching test identities
clears the previous workspace's displayed data and draft fields.

In the native local preview, a new confirmed fixture workspace opens on
Welcome. The user can start with the supplied sample accounts or add one
sample Bank, Wallet, or Cash account in Initial setup. The fixture API records
completion and any opening account together, within the authenticated
workspace. Completed and older fixture workspaces open on Home. Settings
can replay the Welcome preview without changing any account or ledger.

**GSD reconciliation, 2026-11-20:** `.planning/PROJECT.md` is the current product
context and `.planning/ROADMAP.md` is the only active roadmap. This document
retains existing implementation/API/billing contracts and historical evidence.
Older self-containment rules, Factory execution priorities, Kotlin tasks and
Sheet-as-only-a-landing-surface claims are superseded by current owner decisions.
No automatic commit is authorized. User Sheets remains the canonical financial
ledger; server credit/billing records remain separate and authoritative.

**Purpose:** the main single-file context for agents working on zippp. It
holds product laws, backend API and billing contracts, the Expo app map, the
milestone summary, risks, and env names. Kotlin material is kept only as a
historical appendix at the end.

**Source order (binding for agents):**

1. `.planning/PROJECT.md`, `.planning/ROADMAP.md`, and `.planning/STATE.md`
   hold current product context, milestones, and status. Agents may read them.
   If they conflict with this file, they win.
2. This file holds existing contracts (section 7), laws, and orientation.
3. Source code is the implementation truth. If code and this file disagree,
   trust the code and fix this file in the same change.

**Other reading rules:**

- Other markdown under `spec/` (theme specs, audits, reviews, Pi brief, master
  factory spec, archives, `android-spec/`) is human or historical material. It
  is not required reading and does not set current priorities.
- You may read and edit source code under `src/`, `apps/expo-compat/`, and
  `tools/factory/`. The root `android/` Kotlin project no longer exists.
- You may edit `spec/wording.txt` when changing user-visible copy. Format:
  `key = value` lines with EN/ID sections. Expo copy is generated from it into
  `apps/expo-compat/src/generated/wording.ts` by
  `apps/expo-compat/scripts/generate-copy.mjs`.
- Factory entity files under `spec/themes/03-zippp-software-factory/entities/`
  are historical trackers. Do not use them to pick work.
- Do not invent API shapes, column maps, or store behaviors that contradict
  this file or the code.

**Snapshot:** 2026-11-22\
**Previous snapshot:** 2026-11-16 (superseded)\
**Repository:** `github.com/masjames/zippp.link`  
**Local path:** `/Users/mm/Dev/adit/zippp`  
**Production:** `https://www.zippp.link` and `https://www.zippp.link/id`  
**Preview:** `https://preview.zippp.link`

**What changed through 2026-11-22:**

1. **2026-11-20 owner direction:** the Kotlin `android/` project is deleted.
   Expo + React Native + Tamagui under `apps/expo-compat/` is the app. Its
   generated Android host `apps/expo-compat/android/` is required and kept.
2. **GSD is the workflow.** `.planning/` is the source for current status.
   Factory execution priorities (ROAD-001 phases, FEAT-102 / FEAT-115 next) are
   superseded.
3. **M1 and M2 passed.** Expo talks to a real loopback HTTP API backed by
   synthetic SQLite fixtures. Brand v3 colors are in place.
4. **M3 is in progress.** Plans 03-01 to 03-09 are complete. 03-10 (edit an
   unpaid scheduled payment) is open.
5. **2026-11-22 local gates:** root `npm test` 121 of 122 passing (the
   local-finance test file fails to load, see section 11). Expo tests 23 of 23
   passing. Root and Expo `tsc --noEmit` pass.
6. Production mobile stays dark. No production, Preview, or real Google calls
   are part of the current workflow.

Earlier snapshot notes (2026-11-03 commit hygiene, 2026-11-16 v2 baseline
`9799859786d238c3796910cbacbe01cb62d51d78`, local dummy preview) are history.
The dummy preview flag `ZIPPP_LOCAL_DUMMY_AUTH=1` still exists in code and still
blocks all non-bootstrap APIs and non-GET actions.

---

## 0. How to use this file

1. Read `.planning/STATE.md` first, then this file once per session.
2. Treat the laws in section 3 and the contracts in section 7 as binding unless
   `.planning/` or the code says otherwise.
3. Before claiming "shipped", re-check `git status`, the test and type gates in
   section 17, and observed behavior. Status sections here are a snapshot.
4. Do one task at a time. The current task is in `.planning/STATE.md`.
5. Protect dirty work. Do not stage, commit, push, reset, clean, or delete
   unless the owner asks. Never `git add -A`.
6. Never print `.env*`, tokens, Preview bypass values, or `tools/factory/.factory-key`.

---

## 1. One-sentence product

**Zippp Space** is a personal finance OS: capture spend (scan, manual, or
notification prompt), track assets and goals, share a Space with anyone you
trust. The Expo app is the client; pay on the web only (DEC-002).

The user's Google Sheets is the eventual canonical accepted financial ledger,
and receipt files live in the user's Drive. ZIPPP keeps only a disposable,
user/Space-scoped cache. The older "Sheet is only a landing surface" wording is
superseded.

---

## 2. Current strategic state

zippp pivoted away from WhatsApp because low-ticket receipt scanning could not
absorb Meta conversation fees and Twilio markups.

The active product shape is:

1. **Expo app** (`apps/expo-compat/`, Expo + React Native + Tamagui) is the
   private finance app. It targets 18 screens: Welcome, Setup, Home, Expense,
   Capture, Inbox, Review, Income, Activity, Transaction, Spending, Accounts,
   Cashflow, Payment, Savings, Coaching, Settings, and Well-being, plus CSV/XLSX
   statement import. See section 8.
2. **Next.js backend and web** (`src/app`) keep the existing contracts in
   section 7: Google OAuth, Sheet setup, Web-only billing and credits, devices,
   Spaces, Telegram. The dev-gated `/api/local-finance` routes serve the
   synthetic local workflow.
3. **Marketing site** (`/`, `/id`, persona and comparison pages) is a separate
   product from the private app.
4. **Telegram bot** (`src/lib/telegram/`) handles linking, `/saldo`, `/bantuan`,
   and alerts.
5. **WhatsApp is archived.** Do not add WhatsApp features. Legacy `src/lib/wa/`
   code remains until a cleanup task removes it.
6. **Software Factory** (`tools/factory/`) still exists as a local tool. It no
   longer sets execution priorities. GSD does.

**Current production posture:** mobile API is dark. `MOBILE_API_ENABLED` is not
set in Production. Production mobile must not be enabled. Preview status is in
section 10 and is unverified for this snapshot.

**Current milestone (from `.planning/STATE.md`, 2026-11-22):**

- M3 application workflows, in progress. 03-01 to 03-09 complete.
- Open: 03-10, edit an unpaid scheduled payment (APP-10), and the screen
  deviations recorded by 03-09. See section 19.
- All M3 work uses synthetic local data and deterministic mock extraction.

---

## 3. Product laws (non-negotiable)

**Direction authority:** current owner decisions in `.planning/PROJECT.md`.
DIR-001 and DEC-* cards are kept where PROJECT.md reconciles them. If this file
conflicts with `.planning/`, **`.planning/` wins**.

1. **Zippp Space is the product.** Personal finance OS; shared Space; not a
   multi-persona receipt mill.
2. **Check before Accept / confirm.**
   Nothing is trusted without explicit human confirmation.
3. **Never invent values.**
   If OCR/model output cannot be grounded in the image text, the value is nulled
   or flagged. Unknown stays empty.
4. **Money = monthly subscription + fair-use usage %; checkout web-only.**
   Legacy “1 credit = 1 Terima” may still run in code until ROAD Phase 6.
   Do not design new UX around credits. Failed reads / Buang still cost zero.
5. **Data boundary.**
   The photo path never touches Google OAuth tokens, sheet ids, sheet contents,
   or Drive files. The sheet path never calls an AI provider.
6. **Server decides money and admin.**
   Never trust the browser or mobile client for balance, entitlement, or admin.
7. **Every user-visible string lives in `spec/wording.txt`.**
   Expo copy is generated from it. Do not hardcode UI copy.
8. **No receipt image store on zippp servers.**
   Optional photo proof goes to the user's Drive only.
9. **No em dashes or hype words** in user-facing copy.
10. **No secrets in git, logs, or `NEXT_PUBLIC_*`.**
11. **The Expo app is the client** (DEC-003, as reconciled 2026-11-20). There
    is no native billing and payment stays web-only. Opt-in notification
    prompts are in scope for M5 (DEC-004). Accessibility-service scraping is
    not. Do not restore the Kotlin project.
12. **User Google Sheets is the canonical accepted financial ledger**, with
    receipt files in the user's Drive. ZIPPP stores only minimal operational
    metadata and a disposable, user/Space-scoped cache. Local SQLite fixtures
    are development test data, never a second ledger.

---

## 4. Personas, templates, sheet layout, pricing

**ICP now:** personal finance Member + Zippp Space mates (DEC-001).

**Parked as ICP:** Sonny / Fais / Bagas business mills.

**Not building yet (phased):** full bank sync, Accessibility scrape, Android IAP.
Assets + goals are in DIR scope via ROAD phases.

**Not building:** Accurate/Jurnal/Xero clone as the pitch, stock deduction,
inventory truth, payroll, tax periods.

### 4.1 Personas → templates

| Who | Template id | Status | Job |
|---|---|---|---|
| Member | `personal-expense` | **Active bridge** | Personal spend |
| Space | (future Space schema) | ROAD | Shared personal finance |
| Legacy | `resto-inventory` / `sales-recap` / `reimbursement` / `custom` | **Parked** | Do not market or expand |

### 4.2 Mill vs ops fields

Mill (from extract; never invent):

```text
merchant, date, currency, category,
line_items: description, qty, unit_price, amount,
subtotal, tax, total
```

Ops (human only; never from the model):

| Field | Templates |
|---|---|
| staff, outlet | `resto-inventory` |
| payment | `personal-expense`, `sales-recap` |
| customer | `sales-recap` |
| purpose | `reimbursement` |

Shared on every zippp-owned row: **Receipt ID** (scan id), **Captured at**
(server ISO), **Photo** (Drive hyperlink or empty). Photo default **on** for
`reimbursement`, **off** for others (Settings toggle).

### 4.3 Column maps

**T1 `resto-inventory`:** Date, Supplier←merchant, Item←line description, Qty,
Unit (blank/constant), Unit price, Line amount, Tax (last line only), Receipt
total (repeats), Staff (op), Outlet (op), Category (model, editable), Notes,
Photo, Receipt ID, Captured at.

**T2 `personal-expense`:** Date, Merchant, Description, Qty, Amount, Tax (last),
Total (repeat), Category, Payment (op: Cash, Debit, Credit, QRIS, E-wallet,
Transfer), Notes, Photo, Receipt ID, Captured at.

**T3 `sales-recap`:** Date, Item, Qty, Unit price, Amount, Discount (empty unless
later mapped), Nota total (repeat), Payment (op: Cash/QRIS/Transfer), Customer
(op, optional), Notes, Photo, Receipt ID, Captured at. **No Merchant column.**
Daily block is the product. Do not market until handwritten eval exists.

**T4 `reimbursement`:** Date, Merchant, Description, Qty, Amount, Tax, Total,
Category, Purpose (op, session-remembered), Photo **on by default**, Notes,
Receipt ID, Captured at. One month tab = one claim period. No status workflow.

**T5 `custom`:** Row 1 of user's tab is schema. Map mill fields to existing
headers only. No Summary, no daily block, no photo pipeline.

### 4.4 Dropdown lists (warning-only validation at tab create)

- Category T1 ID: Bahan baku, Minuman, Kemasan, Kebersihan, Peralatan, Lainnya
  (EN: Ingredients, Beverages, Packaging, Cleaning, Equipment, Other).
- Category T2/T4 ID: Makanan, Transport, Belanja, Tagihan, Kesehatan, Hiburan,
  Lainnya (EN: Food, Transport, Shopping, Bills, Health, Fun, Other).
- Payment T2 / T3: as above.
- Staff/Outlet T1: from workspace lists; `strict: false`.
- Model category is written even if not in the list.

### 4.5 Sheet layout (Rev 2 — designed; **not implemented** yet)

Target structure for zippp-owned templates:

```text
[zippp] <Template>
├── Summary          first tab: Month | Receipts | Total
├── 2026-10          YYYY-MM from a known receipt date
├── ...              12 most recent months visible
└── older tabs       hidden (not deleted) when age > 12 months
```

On Accept (target order): validate → spend → `ensureMonthTab` (headers,
formatting, validation, daily block) → optional Drive upload → append →
Summary row if new tab → hide old tabs. Concurrent create must tolerate
"sheet already exists".

**Daily block** (right of data, 2-col gap): one row per day of month at create;
Receipts = COUNTUNIQUEIFS on Receipt ID; Total = SUMIF Amount + SUMIF Tax;
Month footer = SUM of those.

**Photo proof (target):** folder `[zippp] Receipts/YYYY-MM/` via `drive.file`;
file `YYYY-MM-DD <merchant> <scanId8>.jpg`. Append fail → trash + refund.
Upload fail → append without link, soft notice. zippp keeps no server image copy.

**Modules to create:** `src/lib/google/sheet-layout.ts`,
`src/lib/google/sheet-style.ts` (constants), `src/lib/google/drive.ts`
(product proof; distinct from `drive-donation.ts`).

**As-shipped today:** single `sheet_tab`, no Summary, no daily block, no product
Drive proof upload.

### 4.6 Review card ops (web; Expo app target)

| Template | Extra card fields |
|---|---|
| T1 | Staff (dropdown, remembered), Outlet (default / dropdown) |
| T2 | Payment optional |
| T3 | Payment Cash/QRIS/Transfer, Customer optional |
| T4 | Purpose free text, session-remembered |

Common: merchant, date, line items, total, category. Hard flags block Accept /
Terima until edit or acknowledge. An unknown receipt date stays empty unless
the user enters one. Corrections POST `/api/corrections` with before/after/flags/run id.

### 4.7 Pricing and credits

**North star (DEC-002):** monthly subscription + fair-use usage %; checkout
web-only. The app shows plan status and usage only. It never sells.

**Legacy in code until ROAD Phase 6 (FEAT-117):**

- 1 credit = 1 successful Accept / Terima. Failed read and Buang = 0.
- Lots expire **30 days**; spend earliest-expiring first.
- Block Snap/Send at zero credits. Low-credit warn under **10**.
- **Indonesia:** Rp **150**/credit; min **Rp 15.000 = 100** scans; presets
  15k / 30k / 50k / 100k → 100 / 200 / 333 / 666. Invite min Rp 10.000.
  Pay: Kasera QRIS primary; manual GoPay fallback. DOKU halted.
- **International:** Paddle **100 credits / $9** one-time.
- **Referral:** referrer 20% of referred top-ups (floor credits); referred +20
  once after first top-up. Only free-credit path. No trial tier.
- `billingConfigured()` requires Upstash REST. Without it, credits are not
  enforced (Production must use Upstash).

- Expo Web top-up reads authenticated `/api/topup/config` for region, method
  availability, invite-aware limits, presets, and public Paddle checkout fields
  only (`clientToken`, `priceId`, `env`, credits, USD). Never send Paddle
  `apiKey` or `planPriceId` to a browser. Order creation and payment checkout
  remain explicit user actions; server endpoints retain billing and ownership
  checks. QRIS status responses include server-calculated credit totals.

### 4.8 Rev 2 web UI targets (partially shipped)

- Header credit pill on `/app` (`⚡ N`); Accept label `Accept · 1 credit`.
- Top-up preview line; after paid → Back to camera.
- Wizard cards use persona wording + sample columns.
- Settings: staff/outlets (T1), photo-proof toggle (T1/T4).
- Landing: four persona cards; Worldwide/Indonesia region dropdown; ID pricing
  copy at Rp 15.000 entry.
- Audit Tasks 2 (presets/pill) marked done in audit; Tasks 3–7 (templates layout,
  sheet-layout, review ops UI, Drive, landing) still open in code.

---

## 5. Core user flows

### Web sign-in and sheet setup

```text
Landing
  -> Google OAuth
  -> connect or create a [zippp] Google Sheet
  -> choose template
  -> Home -> Snap / review / accept
  -> top up when credits are zero and capture is requested
```

Google account identity is the verified OAuth token subject (`sub`). If token
identity cannot be resolved, sign-in and Sheet connection fail closed; never
substitute a generic placeholder user ID. The Web OAuth callback logs only a
fixed failure message for provider or storage exceptions, not their contents.
The M4 callback route tests use synthetic OAuth data; see `.planning/STATE.md`
for live verification status. Sheet setup on Expo Web creates a workbook only
after explicit Create sheet submission. The connect route rejects non-object
JSON before provider I/O and redacts unexpected failure details from logs.
The isolated localhost Sheet smoke runner opts into a durable per-user,
per-title creation claim. With that guard active, an unconfirmed create returns
`SHEET_CREATE_UNCONFIRMED` and cannot retry creation for the same title inside
that runner. A completed request only replays the still-connected workbook.
The scratch claims are removed after the runner exits; production still has
only its existing duplicate-name check, not a concurrent idempotency guarantee.
Web connect recognizes the exact Personal expense header layout on an existing
workbook and preserves a known mapping when the saved tab and headers match.
The localhost reopen-only runner rejects workbook creation.

Guard order:

1. loading
2. no session -> landing
3. no sheet -> sheet setup
4. Home, Inbox and settings remain readable with zero credits
5. zero credits on capture -> top-up; otherwise `/app/home`

Web Home reads receipt totals from the signed-in user's saved personal-expense
Sheet mapping through `/api/cashflow/legacy-summary`. It groups repeated
line-item totals by receipt ID, separates IDR and AUD, uses the browser's
time zone and a Monday-start week, and flags unreadable or future-dated rows.
Other templates are unsupported on Home. This is not a complete cash ledger:
income and account balances are unavailable, not zero. No real workbook
behavior was verified during local synthetic testing.

### Web capture and review

```text
camera / upload
  -> extraction
  -> review card
  -> edit if needed
  -> Accept
  -> 1 credit spent
  -> append to Sheet
```

Web capture drafts are kept in IndexedDB. Interrupted extraction resumes as
queued work; interrupted or accepted sends return to review and are never sent
automatically. IndexedDB operations report success only after their transaction
commits.

Database version 3 stores one non-extractable AES-GCM key per authenticated
Google user ID in the `keys` object store. The image bytes and receipt payload
(thumbnail, receipt, editable fields, source, status, debug, errors, and
contribution state) are ciphertext. Item ID, owner ID, creation timestamp,
encryption version, and IVs remain clear; AES-GCM associated data binds owner,
item ID, and timestamp. Image bytes are immutable for an item ID; replacing a
photo requires a new ID, so metadata edits can reuse the image ciphertext.

New writes have no plaintext fallback. If Web Crypto or persistent key storage
is unavailable, draft initialization and capture fail closed. Owner-bound
plaintext legacy items are replaced only after the encrypted write transaction
commits. Unowned legacy items remain hidden and unchanged until explicit user
import; they are encrypted after import. A missing key for encrypted rows does
not create a replacement key or delete ciphertext.

This protects persisted bytes from casual database inspection only. Same-origin
JavaScript can retrieve the non-extractable key and request decryption; this is
not end-to-end encryption or protection against XSS or device compromise. Key
loss can make ciphertext unrecoverable. Native Android encryption and device
behavior remain unverified; native checks are deferred to the owner's Mac.

Web drafts remain partitioned by authenticated Google user ID. Web append,
correction, contribution, and receipt-summary requests carry the expected user
ID and reject a session mismatch before user-specific side effects. On browser
foreground, the current server identity is revalidated; account-specific
screens stay masked until the check passes, and a changed account reloads the
app. A failed check leaves drafts hidden until reload.

Home shows a count of locally queued receipts. `/app/inbox` lists their
statuses and opens a selected item in the existing review flow without sending
it. When credits are exhausted, the list remains readable but review and
capture retain the top-up guard.
Local dummy preview is for UI-only inspection. Only Next development mode with
`ZIPPP_LOCAL_DUMMY_AUTH=1` creates a synthetic client identity; the
`ZIPPP_LOCAL_DUMMY_HOST` value permits the tailnet hostname. It never creates a
server-authenticated session. Home and Inbox remain accessible with truthful
empty states; capture is disabled. Middleware returns 403 for all application
API calls except auth-bootstrap reads. Production and Vercel cannot enable this
mode.

### Android capture (historical Kotlin client, deleted 2026-11-20; not an instruction)

```text
first launch
  -> pairing screen
  -> enter 8-character code from web Settings
  -> receive mobile JWT
  -> camera
  -> capture
  -> POST /api/extract
  -> review
  -> Terima / Ubah / Buang
  -> POST /api/sheets/append
```

### Telegram

```text
web Settings -> Connect Telegram -> t.me/zippp_bot?start=link_<token>
  -> bot links private chat to Google user
  -> /saldo returns scan quota + sheet title
  -> low-credit, top-up, and new-device alerts
```

---

## 6. Architecture overview

```text
Web browser
  -> Next.js App Router on Vercel
     -> Google OAuth
     -> Google Sheets API
     -> Upstash Redis (sessions, credits, pairing, devices)
     -> Kasera QRIS / Paddle
     -> Telegram Bot API

Expo app (apps/expo-compat)
  -> local workflow: http://127.0.0.1:4318/api/local-finance (synthetic, dev only)
  -> existing receipt client: POST /api/extract, POST /api/sheets/append
  -> mobile bearer JWT contracts in section 7 still exist in the backend

Telegram
  -> POST /api/telegram/webhook
  -> Redis link mappings
  -> balance / workspace lookups
```

### Stack

| Layer | Choice |
|---|---|
| Web | Next.js App Router, TypeScript, Tailwind, Vercel |
| Auth | Google OAuth, `spreadsheets`, `drive.file`, `userinfo.email` |
| Session store | Upstash Redis REST, then Vercel Blob, then filesystem |
| Credits | Upstash Redis, atomic Lua spend/grant |
| Payments | Kasera QRIS (ID), Paddle (intl), manual GoPay fallback |
| Extraction | PP-OCRv6 -> DeepSeek Flash -> verifier -> Gemini last resort |
| App | Expo SDK ~58, React Native 0.88, Tamagui 3, expo-router (Kotlin client deleted) |
| Local API | Node HTTP host on 127.0.0.1:4318, Node SQLite fixtures (development only) |
| Telegram | Bot API, webhook, private-chat linking |
| Copy | `spec/wording.txt` through `src/lib/content.ts` |

### Data boundary

The photo path and the Google path must stay disjoint.

```text
photo path:
  /api/extract -> extract-pipeline -> PaddleOCR / DeepSeek / Gemini

sheet path:
  /api/sheets/append -> credit spend -> Google Sheets API
```

Enforced by `src/lib/data-boundary.test.ts`.

Rules:

- `/api/extract` accepts only the `image` form field.
- `/api/extract` imports `src/lib/auth/mobile-auth.ts`, never the
  Google-aware `src/lib/auth/request-user.ts`.
- The extraction pipeline receives only a `File`.
- `/api/sheets/append` imports no AI module.
- No Google token, sheet id, sheet contents, or Drive file reaches an AI
  provider.

---

## 7. Backend contracts

**Code check, 2026-11-22.** Each contract below was compared with `src/`.
Notes per contract:

| Contract | Result |
|---|---|
| 7.1 Web session | Not re-checked in detail. Unverified. |
| 7.2 Mobile gate | Code matches (`src/lib/mobile/config.ts`). Production and Preview env values are unverified for this snapshot. |
| 7.3 Pairing | Code matches (alphabet, 10 min TTL, `SET NX`, `GETDEL`, per-hour limit). Legacy: its only client was the deleted Kotlin app. |
| 7.4 Mobile JWT | Code matches (HS256, aud, iss, ver, scope, 30 days). Legacy client, backend kept. |
| 7.5 Devices | Code matches key names and Lua touch. Legacy client, backend kept. |
| 7.6 Resolver | Fixed below. `/api/extract` uses `mobile-auth`, not this resolver. Known gap: `/api/billing/subscribe` and `/api/billing/balance` do not reject or trim mobile callers. |
| 7.6 FEAT-119 | Still not built. Sheet, notice, contribute and device routes read the web cookie only. |
| 7.7 Extract | Code matches (`image` only, JPEG/PNG/WebP, 12 MB, `scanId`, debug trace). |
| 7.8 Verifier | Covered by `verify-receipt.test.ts`; passes. |
| 7.9 Review FSM | Web contract kept. Android lines are legacy. |
| 7.10 Append | Code matches, plus `plan_used_pct` in the success body. Refund key mismatch still exists (section 11). |
| 7.11 Formula safety | Covered by `sheet-safe.test.ts`; passes. |
| 7.12 Credits | `IDR_PER_CREDIT = 150` and `CREDIT_TTL_DAYS = 30` match. More `bill:*` keys exist than listed. Pricing table values beyond those two constants are unverified. |
| 7.13 Telegram | Code matches key names, timing-safe compare, commands, 600 s link TTL. |
| 7.14 App version | Code matches. Legacy: no current client. |
| 7.15 Spaces | Routes and 7-day hashed invites match. Extra routes exist: `/api/spaces/[spaceId]/assets`. |
| 7.16 Local finance | New. Development-only synthetic API used by the Expo app. |

### 7.1 Web session

- Cookie: `zippp_sid`.
- Encrypted with `TOKEN_ENCRYPTION_KEY` (AES-256-GCM).
- Holds the Google user id.
- Token and workspace records are keyed by that id.
- Web sign-out deletes tokens and workspace and clears the cookie.
- Google access removal is at `myaccount.google.com/permissions`.

### 7.2 Mobile API gate

- `MOBILE_API_ENABLED` must be exactly `"true"` to enable mobile endpoints.
- Default is false.
- When false:
  - pairing endpoints return 404
  - bearer auth is rejected
  - the web device UI is hidden
- Production had no `MOBILE_API_ENABLED` and no `MOBILE_JWT_SECRET` at the last
  recorded check. Keep it that way.
- Preview had both enabled at the last recorded check. Unverified for 2026-11-22.

### 7.3 Pairing

**Code format**

- 8 characters from Crockford Base32:
  `0123456789ABCDEFGHJKMNPQRSTVWXYZ`
- Displayed `XXXX-XXXX`.
- 40 bits of entropy.
- Input is case-insensitive.
- Hyphens and whitespace are ignored.
- `O -> 0`, `I/L -> 1`, `U -> V`.

**Storage**

```text
auth:pair:<sha256(code)> -> { userId, email, createdAt, expiresAt }
TTL: 10 minutes
```

- Only the hash is stored.
- Generated with a CSPRNG using a `SET NX` loop.
- One active code per user.
- A new code invalidates the previous code.

**Consumption**

- `GETDEL`, single-use.
- Two concurrent claims cannot both succeed.
- Failed claims return the same generic error.

**Limits**

- 10 claim attempts per IP per 10 minutes.
- 5 generated codes per user per hour.
- Store failure fails closed in production.

**Endpoints**

`POST /api/auth/pair/generate` (web session)

```json
{
  "ok": true,
  "code": "ABCD-EFGH",
  "expires_at": 1792684800,
  "qr_payload": "zippp://pair?code=ABCDEFGH"
}
```

`POST /api/auth/pair/claim` (public, rate-limited)

```json
{
  "pairing_code": "ABCD-EFGH",
  "device_id": "uuid",
  "device_name": "Pixel 8",
  "app_version": "1.0.0",
  "platform": "android"
}
```

Success:

```json
{
  "ok": true,
  "token": "<jwt>",
  "expires_at": 1795276800,
  "user": {
    "email": "user@example.com",
    "credits": 85,
    "billing_configured": true
  },
  "workspace": {
    "ready": true,
    "spreadsheet_name": "Pengeluaran 2026",
    "template_id": "resto-inventory",
    "headers": ["Date", "Supplier", "Item"],
    "column_map": { "date": "Date", "merchant": "Supplier" },
    "staff_names": ["Sonny"],
    "outlets": ["Pusat", "Cabang"],
    "default_outlet": "Pusat",
    "photo_proof": false
  },
  "device": { "id": "uuid", "name": "Pixel 8" }
}
```

Errors:

```text
INVALID_PAIRING_CODE  401
RATE_LIMITED          429
DEVICE_CONFLICT       409
STORE_UNAVAILABLE     503
SERVER_MISCONFIGURED  503
```

### 7.4 Mobile JWT

Claims:

```json
{
  "sub": "<google_user_id>",
  "email": "user@example.com",
  "device_id": "uuid",
  "jti": "uuid",
  "aud": "zippp-mobile",
  "iss": "zippp.link",
  "ver": 1,
  "scope": "mobile_scan",
  "iat": 1792684800,
  "exp": 1795276800
}
```

- Algorithm: HS256 only.
- Secret: `MOBILE_JWT_SECRET`, at least 32 bytes.
- Missing secret in production fails closed.
- Lifetime: 30 days.
- Verification checks:
  - header algorithm
  - signature
  - `aud`
  - `iss`
  - `ver`
  - `scope`
  - `exp`
  - `iat`
  - `jti`
  - `device_id`
  - device `user_id` equals `sub`
- Revoked device or stale `jti` returns `401 DEVICE_REVOKED`.

### 7.5 Devices

Redis:

```text
auth:device:<device_id> -> {
  device_id, user_id, device_name, app_version, platform,
  paired_at, last_seen_at, revoked, revoked_at, jti
}
auth:user_devices:<user_id> -> set of device ids
```

Rules:

- A device id cannot belong to two users.
- Re-pairing the same device replaces its `jti`.
- `touchDevice` updates `last_seen_at` with an atomic Lua check so a revoke
  cannot be overwritten.
- Web lists devices and can revoke one or all.
- Mobile logout revokes the current device.
- A lost phone is revoked from web Settings.

Endpoints:

```text
GET  /api/auth/devices          web session only
POST /api/auth/device/revoke    web session only
POST /api/auth/logout           mobile bearer or web session
```

### 7.6 Request user resolver

`requestUser(req)`:

1. If an `Authorization: Bearer` header is present and mobile is enabled:
   - verify the JWT
   - verify the device and user binding
   - return `{ userId, email, admin:false, source:"mobile", deviceId }`
2. Otherwise fall back to the web cookie session.
3. Never accept a mobile token on admin, top-up, invite, or payment routes.
4. Pass an explicit `userId` to every store and Google helper:
   - `loadTokensForUser(userId)`
   - `loadWorkspaceForUser(userId)`
   - `appendRows(..., userId)`

Routes using it (checked 2026-11-22):

```text
/api/sheets/append
/api/billing/balance
/api/billing/plan
/api/billing/subscribe
/api/corrections
/api/auth/logout
/api/cashflow/legacy-summary
/api/receipts/file
/api/sheets/disconnect
/api/spaces/** (all Space routes)
```

`/api/extract` does not use it. It uses `resolveBearerUser` from
`src/lib/auth/mobile-auth.ts`, as the data boundary requires.

Known gap: rule 3 is not enforced on `/api/billing/subscribe` today. The code
does not reject a mobile token there. This is listed under FEAT-119 below.

#### GET /api/auth/mobile/me

Bearer only, `Cache-Control: no-store`. Dark (404) unless the mobile API is on.
Pure shaping lives in `src/lib/mobile/me-workspace.ts` (tested).

```json
{
  "ok": true,
  "user": { "email": "a@b.co" },
  "plan": { "status": "active", "used": 12, "included": 200, "used_pct": 6, "period_end": 1795276800 },
  "device_id": "uuid",
  "spaces": [{ "id": "…", "display_name": "…", "role": "owner" }],
  "workspace": {
    "ready": true,
    "template_id": "sales-recap",
    "spreadsheet_id": "…",
    "spreadsheet_title": "Pengeluaran 2026",
    "payment_options": ["Cash", "QRIS", "Transfer"],
    "staff_names": [], "outlets": [], "default_outlet": null,
    "photo_proof": false
  }
}
```

`plan` and `workspace` are `null` when absent. The response has no credit count
on purpose: the client shows fair-use percent (`plan.used_pct`), never a balance
(DEC-002). `PLAN_INCLUDED_CAPTURES` defaults to 300 in `src/lib/billing/config.ts`;
the 200 above is only an example. `spreadsheet_title` feeds the sheet pill on the capture screen.

#### PLANNED: bearer auth for sheet, device, notice and contribute routes (FEAT-119)

Not built (checked 2026-11-22). Historical design in
`spec/themes/03-zippp-software-factory/android-spec/09-bearer-route-slice.md`,
written for the deleted Kotlin client. Reassess for Expo under M4. Today these
routes read the web cookie only, so a phone cannot set up a sheet:

```text
POST /api/sheets/connect        list | find | create | pick by spreadsheetId
GET  /api/sheets/workspace      DELETE stays web only
PUT  /api/sheets/map            add input caps
GET  /api/notices, POST /api/notices/read
POST /api/contribute
GET  /api/auth/devices          list only, adds current:true
POST /api/auth/device/revoke    one device id; revoke_all stays web only
POST /api/auth/mobile/google-grant   new: server_auth_code, stores Drive and Sheets tokens
```

Rules for the slice:

- Use `resolveRequestUser` and pass `user.userId` into every store and Google helper.
  The helpers in `src/lib/google/sheets.ts` (`findZippSpreadsheets`,
  `getSpreadsheetMeta`, `getHeaderRow`, `writeHeaderRow`, `createSpreadsheet`,
  `createTemplateSpreadsheet`) currently read the cookie and need a `userId`
  parameter. Remove the `"google-user"` fallback in `sheets/connect`.
- A phone-only Google user has no Drive or Sheets tokens (`/api/auth/mobile/google`
  stores none). `google-grant` exchanges an Android `serverAuthCode` and saves tokens
  only when the Google `sub` equals the bearer user id.
- Responses carry a stable `code`; Android never shows the English `error` text.
- Close two DEC-002 gaps: `POST /api/billing/subscribe` rejects mobile tokens, and
  `GET /api/billing/balance` drops `credits`, `refCode`, `referralEarned` and `invite`
  for mobile callers.
- Rate limit create, pick, map, revoke, contribute and grant. No shared limiter exists
  today; add one in `src/lib/billing/redis.ts`.
- `/api/extract` keeps `mobile-auth.ts`. The data-boundary test must stay green.

### 7.7 Extract

`POST /api/extract`

- Multipart form.
- Only `image` is accepted.
- JPEG, PNG, or WebP.
- Max 12 MB.
- Optional mobile bearer.
- Web requests remain compatible without a bearer.
- Returns receipt JSON plus a server-issued `scanId`.
- Records mobile scan ownership at `scan:owner:<userId>:<scanId>`.
- Does not store the image on zippp servers.
- The response includes an always-on debug trace.

Pipeline:

```text
PP-OCRv6
  -> indexed rows
  -> DeepSeek Flash
  -> verifier
  -> receipt JSON + flags

Fallbacks:
  PaddleOCR failure/timeout -> DeepSeek vision
  DeepSeek failure -> Gemini last resort
  Hedge: vision leg can start in parallel after PADDLEOCR_HEDGE_MS
```

### 7.8 Receipt verifier

`verifyReceipt()` is deterministic grounding:

- Amount, qty, total, date, and merchant must appear in OCR tokens.
- Ungrounded values become `null` and get a flag.
- Row mismatches and low OCR scores get flags.
- Arithmetic mismatches get flags.
- Without OCR text, every present value is flagged `ungrounded`, not silently
  trusted.
- A bad result can trigger one vision re-read.

Flag reasons:

```text
Hard: missing, not_in_ocr, ungrounded, arithmetic
Soft: low_confidence, row_mismatch
```

The Sheet is never written by the model.

### 7.9 Review FSM

```text
Camera
  -> Uploading
  -> Review
     -> hard flags? block Terima until edited or explicitly acknowledged
     -> Ubah: edit fields, mark Diedit, send correction telemetry
     -> Buang: discard, 0 credits
     -> Terima: append, 1 credit
```

Rules:

- `Terima` is disabled while appending.
- On `402 NO_CREDITS`, show a neutral zero-quota state, not a purchase link.
- On `409 SCAN_ALREADY_SENT`, check the stored result and treat it as success if
  the row exists.
- On `401 DEVICE_REVOKED`, clear the local token and return to sign in.
- On `401 GOOGLE_RECONSENT`, tell the user to sign in again on the web.
- If the receipt date is unknown, leave it empty unless the user enters one.

Review card status (FEAT-102, FEAT-118 S9):

- Web `ConfirmCard` (`SnapScreen.tsx`) shows template ops per `src/lib/review-ops.ts`:
  T1 staff and outlet, T2 payment, T3 payment and customer, T4 purpose.
  Staff and outlet are dropdowns from the workspace; payment is a dropdown from
  `PAYMENT_OPTIONS`; customer and purpose are free text. Multiple outlets with no
  default require a pick (`app.check.outletErr`).
- Hard flags (`missing`, `not_in_ocr`, `ungrounded`, `arithmetic`) outline the
  field and show a banner with an acknowledge checkbox. Accept stays disabled
  until each flagged field is edited or the box is ticked.
- An unknown receipt date stays empty until the user supplies one.
- `sendOne` posts `payment`, `purpose` and `customer` as well as staff and outlet.
- The Kotlin review screen that followed this contract is deleted. The Expo
  receipt rules live in `apps/expo-compat/src/receipt-flow.ts` and are tested in
  `apps/expo-compat/tests/receipt-flow.test.mjs`.

### 7.10 Append

`POST /api/sheets/append`

Request:

```json
{
  "scanId": "server-issued-uuid",
  "receipt": {
    "merchant": "string|null",
    "date": "YYYY-MM-DD|null",
    "currency": "IDR|null",
    "category": "string|null",
    "line_items": [
      {
        "description": "string|null",
        "qty": 1,
        "unit_price": 15000,
        "amount": 15000
      }
    ],
    "subtotal": 15000,
    "tax": null,
    "total": 15000
  },
  "staff": "Sonny",
  "outlet": "Pusat",
  "payment": "QRIS",
  "purpose": null,
  "customer": null,
  "photoFileId": "optional Drive file id from POST /api/receipts/file"
}
```

Success:

```json
{
  "ok": true,
  "rows_written": 3,
  "spreadsheet_title": "Pengeluaran 2026",
  "sheet_tab": "Sheet1",
  "scanId": "uuid",
  "credits_remaining": 84,
  "plan_used_pct": null
}
```

Rules:

- Auth: mobile bearer or web cookie.
- `userId` is explicit.
- Workspace must exist and have a column map.
- Staff must be in `staff_names` when that list is non-empty.
- Outlet must be in `outlets`; default outlet is used when omitted.
- Multiple outlets with no outlet returns `OUTLET_REQUIRED`.
- Payment is checked against the template's allowed values.
- Text lengths are capped.
- Max 200 line items.
- All text cells pass through `escapeSheetText()`.
- Credit spend: `scan:${userId}:${scanId}`.
- Result cache: `scan:result:${userId}:${scanId}` for 24h.
- A retry returns the cached result with `duplicate: true`.
- A duplicate spend with no cache returns `409 SCAN_ALREADY_SENT`.
- Append failure refunds.
- A successful append is never refunded because a later balance read failed.
- Mobile must present a server-issued scan id.
- Low-credit Telegram alert is sent after a successful spend.
- When a plan meter applies, no credit is spent; the capture is recorded on the
  plan and `plan_used_pct` is returned.
- (M4, 2026-11-23) Before any spend, the Receipt ID column of the user's Sheet
  is read. If the scanId is already present the route returns success with
  `rows_written: 0, duplicate: true` and no charge. The Sheet is the durable
  idempotency record, so retries are safe even without Upstash. If the column
  cannot be read the route returns `503 APPEND_UNCONFIRMED` and writes nothing.
- One in-flight append per `userId:scanId` per process; a concurrent duplicate
  returns `409 APPEND_IN_PROGRESS`.
- `photoFileId` is linked (Photo column, plain URL) only after Drive confirms
  the file belongs to the caller and carries this scanId in appProperties.
- Successful or uncertain appends invalidate the user's ledger read cache.

#### Receipt files (M4)

`POST /api/receipts/file?receiptId=<scanId>`, body raw `image/jpeg` (max 5 MB).
Uploads to the user's own Drive folder `[zippp] receipts` (drive.file scope,
created by ZIPPP). One file per Receipt ID; a retry returns the same file.
Mobile needs a server-issued scanId. Returns `{ ok, fileId }`. ZIPPP keeps no
copy. Errors: `RECEIPT_ID_INVALID`, `SCAN_NOT_ISSUED`, `UNSUPPORTED_MEDIA 415`,
`TOO_LARGE 413`, `GOOGLE_RECONSENT 401`, `UPLOAD_UNCONFIRMED 503`.

#### Summary cache and disconnect (M4)

`GET /api/cashflow/legacy-summary` accepts web cookie or mobile bearer and
optional `refresh=1`. It returns `freshness: { lastSyncedAt, stale, source }`.
Sheet values are cached per user and spreadsheet (`ledger:v1:<user>:<sheet>`)
for 2 minutes. Remote cache is used only when Upstash and
`TOKEN_ENCRYPTION_KEY` are both set (values encrypted); otherwise memory.
If the Sheet is unreachable, the last copy (up to 24h) is returned with
`stale: true`; reconsent errors never show cached data.

`POST /api/sheets/disconnect` (bearer or cookie) removes only the caller's
ZIPPP workspace link and cache. The Sheet and Drive files are untouched.
Web logout and `DELETE /api/sheets/workspace` also clear the cache.

Error codes:

```text
UNAUTHORIZED            401
DEVICE_REVOKED          401
GOOGLE_RECONSENT        401
NO_CREDITS              402
SCAN_ALREADY_SENT       409
RECEIPT_INVALID         400
RECEIPT_EMPTY           400
SCAN_ID_INVALID         400
SCAN_NOT_ISSUED         400
NO_WORKSPACE            400
STAFF_INVALID           400
OUTLET_INVALID          400
OUTLET_REQUIRED         400
PAYMENT_INVALID         400
ROWS_INVALID            400
APPEND_FAILED           4xx/5xx
APPEND_IN_PROGRESS      409
APPEND_UNCONFIRMED      503
PHOTO_INVALID           400
PHOTO_UNCONFIRMED       503
SERVER_MISCONFIGURED    503
```

### 7.11 Google Sheets formula safety

`escapeSheetText()`:

- Prefixes `'` when a string starts with `=`, `+`, `-`, `@`, tab, or carriage
  return.
- Applied to every text cell from OCR or client input.
- No client-supplied `=HYPERLINK(...)` exception.
- A photo link must be constructed server-side after the image is uploaded.
- The current mobile append body cannot pass a formula.

`appendRows()` uses `USER_ENTERED`, so this sanitization is mandatory. Without
it, a receipt or client edit can inject a formula into the user's Sheet.

### 7.12 Credits and billing

- 1 credit = 1 successful `Terima`.
- Failed reads and `Buang` cost zero.
- Credits are lots with a 30-day expiry.
- Spend earliest-expiring lot first.
- Spend and grant are atomic Lua scripts.
- Every grant needs an idempotency key.
- `billingConfigured()` is true only with Upstash REST env vars.
- Without Upstash, the app runs unconfigured and does not enforce credits.
  Production must use Upstash.

Keys (main ones; `src/lib/billing/` also uses `bill:order:*`, `bill:orders:*`,
`bill:invite:*`, `bill:doku:*`, and `bill:codes`):

```text
bill:acct:<userId>
bill:ledger:<userId>
bill:user:<userId>
bill:idem:<key>
bill:ref:<code>
bill:email:<email>
bill:kasera:<orderId>
bill:kasera:tx:<txId>
bill:kasera:user:<userId>
```

Pricing (historical prepaid values; only the Rp 150 unit and 30-day lots are
confirmed in `src/lib/billing/config.ts`; the rest is unverified):

| | Indonesia `/id` | International `/` |
|---|---|---|
| Unit | Rp 150 / credit | 100 credits / $9 |
| Entry | Rp 15.000 = 100 scans; invite may start at Rp 10.000 | one-time pack |
| Pay | Kasera QRIS; manual GoPay fallback | Paddle |
| Lots | 30-day expiry | same |
| Referral | 20% of referred top-ups; referred +20 once | same |
| Free tier | None; referral is the only free credit | none |

### 7.13 Telegram

Admin alerts:

- `src/lib/telegram/admin.ts`
- Sends to `TELEGRAM_CHAT_ID`.
- Existing callers use `sendTelegram`.
- A Telegram failure never blocks the caller.

User alerts:

- low credit
- top-up confirmed
- new device paired

Link tokens:

- 32 hex chars (128 bits).
- 10-minute TTL.
- Stored as `SHA-256(token)` at `telegram:link:<hash>`.
- Consumed with `GETDEL`.
- Private chat only.
- One chat per user and one user per chat.

Mappings:

```text
telegram:user:<userId> -> chatId
telegram:chat:<chatId> -> userId
telegram:update:<updateId> -> dedupe, 24h
telegram:low_credit:<userId> -> alert dedupe, 24h
```

Webhook:

```text
POST /api/telegram/webhook
Header: x-telegram-bot-api-secret-token
```

- Timing-safe secret comparison.
- `update_id` deduplication.
- Private chat required.
- Commands:
  - `/start link_<token>`
  - `/saldo`
  - `/balance`
  - `/bantuan`
  - `/help`
  - `/unlink`
- Groups are rejected.
- No receipt images through Telegram in this version.
- No purchase CTA in low-credit alerts.

### 7.14 App version / OTA manifest

`GET /api/app-version`

Query or header:

```text
channel=play|sideload
current_version_code=<int>
```

Response:

```json
{
  "ok": true,
  "version_code": 2,
  "version_name": "1.0.1",
  "min_supported_version_code": 1,
  "mandatory": false,
  "release_notes": "Plain text, max 500 chars",
  "channel": "sideload",
  "download_url": "https://.../zippp-v1.0.1-sideload.apk",
  "sha256": "64 hex chars",
  "size": 12345678
}
```

- `mandatory` is computed from `min_supported_version_code`.
- Play channel returns `play_store_url` and no APK URL.
- Legacy. No current client reads this endpoint. The Kotlin sideload plan is
  gone; Expo update strategy is undecided.
- A Play build must not install GitHub APKs.

### 7.15 Zippp Space membership (FEAT-114)

Server: `src/lib/space/space-store.ts` and `invite-store.ts`. A `SpaceRecord`
carries `space_id`, `display_name`, `owner_user_id`, `members[]` (`user_id`,
`email`, `role`, `joined_at`), and `sheet_source_user_id`.

| Method | Path | Who |
|---|---|---|
| GET, POST | `/api/spaces` | any signed-in user; POST creates |
| GET, PATCH | `/api/spaces/[spaceId]` | members; PATCH owner only. GET includes `viewer_user_id` (the caller) |
| POST | `/api/spaces/[spaceId]/invite` | owner only |
| DELETE | `/api/spaces/[spaceId]/members/[userId]` | owner only |
| POST | `/api/spaces/[spaceId]/leave` | members, never the owner |
| GET | `/api/spaces/join?code=` | public preview, no consume |
| POST | `/api/spaces/join` | signed-in invitee |

- Invites are single use, expire in 7 days, and store only a SHA-256 hash.
- An invite created with an email only joins that address; a mismatch leaves it usable.
- The owner cannot leave or be removed. Removing a member also clears their index.
- Web: `/app/settings/space` manages create, invite, remove, leave; `/join?code=`
  is the invite landing page. OAuth login accepts `?next=` (same-origin only).
- `GET /api/spaces` returns each Space with role and member count. The Expo
  `app/space.tsx` and `app/join.tsx` call these routes. Copy says Space, never
  family (DEC-001).
- Asset routes also exist: `/api/spaces/[spaceId]/assets` and
  `/api/spaces/[spaceId]/assets/[assetId]` (FEAT-116, `ledger-store.ts`).

### 7.16 Local finance API (development only)

- Handler: `src/lib/local-finance/service.ts`. Statement parsing:
  `src/lib/local-finance/statement.ts`.
- Hosts: `scripts/local-finance-server.mjs` (Node, `127.0.0.1:4318`) and the
  Next routes `src/app/api/local-finance/{route.ts,session,statement}`.
- Gate: both refuse to run unless `NODE_ENV=development` and
  `ZIPPP_LOCAL_FINANCE=1`. The Next route also returns 404 on `VERCEL` or `CI`.
- Storage: `.data/local-finance/fixtures.sqlite` (ignored by git). Synthetic
  data only. Never a production ledger.
- Identities: fake `test-a` and `test-b`, each with its own Space. A loopback
  session request issues an ephemeral token. Clients do not persist it.
- Commands include `bill.create`, `bill.edit` (with `version`), and `bill.pay`.
  Edits reject paid bills (`BILL_ALREADY_PAID`, 409) and stale versions
  (`BILL_CHANGED`, 409).
- Mutations and their operation (idempotency) keys commit in one SQLite
  transaction. A retried key returns current state.
- The top block of this file states the statement import, bill edit, freshness,
  and onboarding rules for this API.

---

### 7.17 Connected ledger (the user's Sheet; dark unless `ZIPPP_CONNECTED_LEDGER=1`)

Web cookie or mobile bearer (`resolveRequestUser`). Every route answers 404 when the flag is off.
The Sheet is the ledger: tabs Accounts, Transactions, Bills, Receipts, Settings, Journal and hidden
`_zippp_ops`; writes are one RAW `values:batchUpdate`; a revision check returns `LEDGER_CHANGED`;
unreadable cells fail closed as `LEDGER_UNREADABLE` with `tab` and `row`.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/ledger` | snapshot `{ state, revision, updatedAt, ledgerTitle }`; `NO_LEDGER` 404 |
| POST | `/api/ledger` | one command, `Idempotency-Key` required, 8 KB; same reducer as local (`applyLedgerCommand`, mode `connected`, rejects `receipt.mock` and `fixtures.reset`) |
| GET, POST | `/api/ledger/setup` | list owned `[zippp]` ledgers; `attach` or `create`. Create first attaches an owned `[zippp] <name>` that already reads as a ledger (a lost earlier reply), refuses a taken name (`SHEET_NAME_IN_USE` 409), then takes a create-once claim: Upstash `SET NX` when configured, the private file claim in development, and none when deployed without a durable store (`SHEET_CREATE_UNAVAILABLE` 503). An uncertain create leaves the claim pending (`SHEET_CREATE_UNCONFIRMED`) |
| POST | `/api/ledger/statement` | `{ filename, base64, accountId }` CSV/XLSX → preview with duplicates marked; never writes the Sheet. Preview kept 15 min per user and Sheet (memory, or encrypted remote store), replaced by a newer one, deleted after import |

Statement import: `POST /api/ledger` `{ type: "statement.import", input: { previewId, selected } }`.
Unknown, used or replaced previews return `STATEMENT_REVIEW_EXPIRED` 409; duplicate rows cannot be
selected (400). Space detail `GET /api/spaces/[spaceId]` also returns `viewer_user_id`.

## 8. Expo app (`apps/expo-compat/`)

The app is Expo SDK ~58, React Native 0.88, Tamagui 3, and expo-router.
Android package: `com.anonymous.zipppexpocompat`. Scheme: `zippp-expo-compat`.

### Folder map

```text
apps/expo-compat/
├── app/                 # expo-router routes
│   ├── _layout.tsx
│   ├── index.tsx        # entry
│   ├── demo.tsx         # the 18-screen app (in-memory demo or local API mode)
│   ├── capture.tsx  inbox.tsx  settings.tsx  sheet.tsx
│   ├── space.tsx  join.tsx  topup.tsx  topup/
├── src/
│   ├── demo-api.ts                  # demo domain operations and in-memory state
│   ├── local-finance-client.ts      # HTTP client for the local API
│   ├── use-local-finance.ts         # hook for local API mode
│   ├── local-fixture-storage(.web).ts  # pending synthetic requests (SQLite / localStorage)
│   ├── StatementImport.tsx  pick-statement(.web).ts  statement-types.ts
│   ├── receipt-flow.ts  home-data.ts  draft-store(.native).ts  camera-temp(.native).ts
│   ├── design/          # AccountSelect(.web).tsx, ZipppBrand, ZipppIcon
│   ├── components/
│   └── generated/wording.ts         # generated from spec/wording.txt
├── tamagui.config.ts    # ZIPPP tokens (Brand v3 roles and legacy aliases)
├── scripts/generate-copy.mjs        # wording.txt -> src/generated/wording.ts
├── scripts/prepare-local-api.mjs    # adb reverse 4318 and API check
├── tests/               # node:test suites (home-data, receipt-flow, demo-api)
├── .maestro/            # Android UI flows, see README.md there
├── design/SCREEN-PARITY.md          # screen matrix and visual deviations
└── android/             # generated Expo native host. Required. Keep it.
```

### Run it

From the repository root, with an Android emulator already running:

```sh
npm run local:api                                # synthetic API on 127.0.0.1:4318
npm run android:local --prefix apps/expo-compat  # Expo dev client in local API mode
```

`android:local` sets `EXPO_PUBLIC_ZIPPP_LOCAL_API=1`, regenerates copy, runs
`adb reverse tcp:4318 tcp:4318`, and fails if the API is not answering. Metro
uses `localhost:8081`.

Other modes:

- `npm run android:preview --prefix apps/expo-compat` runs the in-memory demo.
  It does not prove HTTP persistence.
- `npm run web --prefix apps/expo-compat` and
  `npm run export:web --prefix apps/expo-compat` for Expo Web. The web export
  uses base URL `/rn`.

### Maestro

Flows live in `apps/expo-compat/.maestro/`:

```text
activity-empty.android.yaml            # Activity search and tab navigation
statement-import.android.yaml          # CSV import with duplicate warning
network/spending-drilldown.android.yaml
network/payment-edit.android.yaml      # 03-10 bill edit flow
network/onboarding.android.yaml        # Welcome and Initial setup
network/workspace-recovery.android.yaml  # offline, stale and lost response
network/fixture-proxy.mjs              # in-memory proxy on 45318 for network flows
```

Example, from the repository root:

```sh
maestro --device emulator-5554 test apps/expo-compat/.maestro/activity-empty.android.yaml
```

Maestro needs Java 17 or 21. `.maestro/README.md` has the exact setup for each
flow, including the statement fixture and the proxy. Maestro was not run for
this snapshot.

### Tests

- Expo unit tests: `apps/expo-compat/tests/*.test.mjs`, run with
  `npm test --prefix apps/expo-compat`.
- Local API HTTP tests: `src/lib/local-finance/service.test.mjs`, run with
  `npm run test:local-api` (also part of root `npm test`).
- Evidence for each plan: `.planning/phases/*/*-SUMMARY.md` and `evidence/`.

### Native capability status

Camera capture uses `expo-camera` and `expo-image-picker`. Draft storage uses
`expo-secure-store` and `expo-sqlite`. There is no notification listener. Real
device and iOS checks belong to M5. Kotlin details are in the appendix.

---

## 9. Web app

### Routes

```text
/                  English master landing
/id                Indonesian master landing
/for-*             Persona landings
/vs-*              Comparison pages
/pricing           Public pricing
/terms             Terms
/privacy           Privacy
/refund            Refund
/contact           Contact
/app               Guard -> /app/home
/app/home          Read-only personal-expense receipt totals
/app/inbox         Local receipt queue and review navigation
/app/snap          Camera + batch review
/app/topup         Top-up (Kasera / Paddle / GoPay fallback)
/app/settings      Balance, language, sheet, devices, Telegram, sign out
/app/settings/sheet  Sheet setup / template wizard
/admin             Orders, grants, invitations (ADMIN_EMAILS only; else 404)
/app/wa-mock       Legacy WA mock (not strategic)
```

### Device UI

- `PairDeviceModal`: 8-char code, countdown, QR (`zippp://pair?code=`).
- `ConnectedDevices`: list + revoke.
- Hidden when `mobileApiEnabled` is false.
- `TelegramLinkPanel`: link/unlink.

### Copy system (runtime string table)

- Path: **`spec/wording.txt` only** (do not move; `content.ts` and
  `next.config.ts` hard-trace it).
- Server parses once via `src/lib/content.ts`; resolve with `src/lib/t.ts`.
- Expo copy is generated into `apps/expo-compat/src/generated/wording.ts` by
  `apps/expo-compat/scripts/generate-copy.mjs`. It runs before `start`, `web`,
  `export:web`, `typecheck`, and `android:local`.
- `scripts/gen-android-strings.mjs` still exists but targeted the deleted Kotlin
  project. The `android:strings` npm script no longer exists.
- Rules: no em dashes; no hype words; never hardcode UI strings.

### Env var names (values never in git or this doc)

Extraction: `EXTRACT_PROVIDER`, `PADDLEOCR_*`, `DEEPSEEK_*`, `GEMINI_*`,
`PADDLEOCR_HEDGE_MS`, `VISION_RETRY_HARD_MIN`.  
Google: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`,
`TOKEN_ENCRYPTION_KEY`, `DONATION_*`.  
Stores: `BLOB_READ_WRITE_TOKEN` or `UPSTASH_REDIS_REST_URL` +
`UPSTASH_REDIS_REST_TOKEN`, optional `ZIPPP_DATA_DIR`.  
Billing: `KASERA_*`, Paddle vars, optional DOKU (halted).  
Mobile: `MOBILE_API_ENABLED`, `MOBILE_JWT_SECRET` (≥32).  
Telegram: `TELEGRAM_*`, `TELEGRAM_WEBHOOK_SECRET`.  
Admin: `ADMIN_EMAILS`.  
App version / OTA: `APP_*` channel version fields.  
WA legacy: `WA_CHANNEL_ENABLED`, `WA_*`.  
Local finance (dev only): `ZIPPP_LOCAL_FINANCE=1`, `EXPO_PUBLIC_ZIPPP_LOCAL_API=1`.\
Local dummy preview (dev only): `ZIPPP_LOCAL_DUMMY_AUTH=1`.\
Factory LLM (local only): `ZIPPP_FACTORY_LLM_API_KEY` or
`tools/factory/.factory-key`.

Never use `NEXT_PUBLIC_*` for secrets. PostHog public key is the exception.

---

## 10. Deployment and repo state

### Production

- `https://www.zippp.link` and `https://www.zippp.link/id`.
- Mobile API dark at the last recorded check (no `MOBILE_API_ENABLED`, no
  `MOBILE_JWT_SECRET`). Not re-checked for this snapshot. Never enable it.
- WhatsApp channel off.
- No production calls are part of the current workflow.

### Preview

- `https://preview.zippp.link`. Last recorded with `MOBILE_API_ENABLED=true`,
  its own `MOBILE_JWT_SECRET`, and Vercel SSO protection. Unverified for
  2026-11-22. Not needed for the current milestone.

### Native builds

- The only native host is `apps/expo-compat/android/` (generated by Expo, kept
  in the worktree as untracked files).
- Kotlin APK targets, flavors, and the Preview test APK are historical. See the
  appendix.

### Repo state (2026-11-22)

- Branch: `v2`. HEAD: `0ad687f` ("Record Mac SSH access outcome").
- Worktree is dirty: 18 modified, 43 deleted, 26 untracked entries in
  `git status --short`. All 43 deletions are under the root `android/`
  (owner-authorized). `.planning/`, `apps/expo-compat/android/`,
  `apps/expo-compat/.maestro/`, `src/lib/local-finance/`, and
  `scripts/local-finance-server.mjs` are untracked.
- Protect this work. No staging, commits, pushes, resets, or cleanups unless the
  owner asks. Never `git add -A`.
- Local verification uses synthetic fixtures only. No real Google, Drive,
  billing, Preview, or Production calls.

---

## 11. Current implementation status

Source: `.planning/STATE.md` and plan summaries, plus gates run 2026-11-22.

### Done and verified (current workflow)

- M0: GSD adopted (`.planning/onboarding/SUMMARY.md`).
- M1: Expo uses a real loopback HTTP API. Manual expenses and mocked receipt
  capture, review, and approval persist across app and server restarts.
  Approval is accepted exactly once, including retries. Two synthetic identities
  are isolated (LOCAL-01 to LOCAL-06).
- M2: Brand v3 semantic colors with legacy aliases. One React DOM account picker
  on web with the native picker kept (BRAND-01, BRAND-02, UI-01).
- M3 plans 03-01 to 03-09: accounts and transfers, transaction correction and
  undo, cash flow settings and bills with payment, savings goals, settings and
  well-being, CSV/XLSX statement import, navigation and freshness states,
  Welcome and Initial setup, and screen comparison at 360 x 715 and 390 x 844
  (APP-01 to APP-09).

### Kept from earlier work (backend, still in code)

- Pairing, mobile JWT, device registry, request-user resolver, server-issued
  scan ids, extract limits, append with formula safety and result cache,
  Telegram linking and webhook, app version endpoint, Space membership and
  assets, plan meter. Their tests in root `npm test` pass.
- Their Kotlin client and all Kotlin device evidence are gone. See the appendix.

### In progress

- 03-10 / APP-10: edit an unpaid scheduled payment from Cash flow without
  creating a transaction. Code for `bill.edit` exists in
  `src/lib/local-finance/service.ts` and a Maestro flow
  `network/payment-edit.android.yaml` exists. The plan is not marked complete.
  `service.test.mjs` currently fails to load (see gates). Unverified.
- Screen deviations recorded by 03-09 are still open: cash flow navigation,
  transaction date editing, and the Settings layout
  (`apps/expo-compat/design/SCREEN-PARITY.md`).

### Not done

- M4 to M7 (section 19).
- FEAT-119 bearer routes for sheet, device, notice and contribute.
- Product Drive photo proof (`src/lib/google/drive.ts` does not exist) and month
  tabs (`sheet-layout.ts` does not exist).
- `src/lib/google/sheet-style.ts`, named in `AGENTS.md`, does not exist.

### Local gates (2026-11-22, synthetic data only)

```text
npm test (root)                       122 tests: 121 pass, 1 fail
  failing: src/lib/local-finance/service.test.mjs does not load:
  "SyntaxError: Identifier 'editKey' has already been declared" (line 249)
npx tsc --noEmit (root)               pass
npm test --prefix apps/expo-compat    23 tests: 23 pass
npx tsc --noEmit (apps/expo-compat)   pass
```

`npm run build`, `npm run export:web`, and Maestro were not run for this
snapshot. The Expo typecheck was run with `npx tsc --noEmit` directly so the
copy generator did not rewrite `src/generated/wording.ts`.

### Known code edge case (billing)

Still present on 2026-11-22. Append spends with idempotency key
`scan:${userId}:${scanId}` (`src/app/api/sheets/append/route.ts`), but
`refundScan()` deletes `bill:idem:scan:${scanId}` without the `userId`
(`src/lib/billing/ledger.ts`, `refundScan`). After a failed append, the refund
grant can succeed while the spend key remains, so a client retry can hit
`409 SCAN_ALREADY_SENT` with no cached result. The refund grant key is
`refund:${scanId}`, also without `userId`. Fix before trusting retries under
flaky networks. The legacy WhatsApp handler spends with `scan:${scanId}`, so it
matches the current refund key.

---

## 12. Known risks

1. **Store compliance is not guaranteed.** Web-only checkout (DEC-002) is a
   review strategy, not a legal category. There is no native billing and no
   purchase CTA, but a store may still treat external purchase as payment for
   an in-app service.
2. **Refund / spend idempotency mismatch.** See section 11. Can strand retries
   after an append failure.
3. **Local tests are red.** `service.test.mjs` does not load, so the local API
   HTTP invariants are not proven for this snapshot.
4. **Dirty worktree.** `.planning/`, the Expo native host, Maestro flows, and
   the local finance API are untracked. Loss risk until the owner commits them.
5. **Mock success is not production readiness.** Local fixtures, mock
   extraction, and Expo Web captures do not prove real Google, auth, device, or
   release behavior.
6. **Month tabs and Drive photo proof are not implemented.** Append still writes
   to a single `sheet_tab`.
7. **Billing gaps for mobile callers.** `/api/billing/subscribe` and
   `/api/billing/balance` do not reject or trim mobile tokens (FEAT-119).
8. **Spec drift.** Factory entity cards, `android-spec/`, and older theme docs
   still describe Kotlin. `.planning/` and the code win.
9. **Factory verification results are in-memory.** `.reports/*.json` are not
   reloaded into the UI on daemon restart.
10. **M4 ledger guarantees on Google Sheets (analysis, not decided).** The local
    API gets its guarantees from SQLite: atomic confirm (mutation and operation
    key in one transaction), bill and transaction version checks, operation-key
    replay, and atomic statement recheck. Google Sheets has no multi-row
    transactions and no conditional writes, so these do not carry over. M4 needs
    an equivalent. One option: keep operation keys, record versions, pending
    review rows, and a per-Space write lock in the server operational store
    (the existing Upstash Redis, user/Space-scoped with TTL), write each
    accepted row with its operation key in a Sheet column, and reconcile by
    reading the Sheet back before reporting success. This keeps Sheets as the
    only ledger, since Redis holds metadata only. Not decided. Must be designed
    and verified in M4.
11. **M5 native code (analysis, not decided).** The notification listener,
    CameraX capture, and Keystore token storage lived in the deleted Kotlin
    project. Expo has `expo-camera` and `expo-secure-store` installed, but no
    notification listener. A `NotificationListenerService` needs custom native
    code in the generated Android host, for example a local Expo module or
    config plugin, so it survives `expo prebuild`. The Kotlin rule
    `allowBackup=false` is not carried over: the Expo host manifest has
    `android:allowBackup="true"` with secure-store backup rules. Camera
    reliability and token storage must be rechecked on a real device. Not
    decided. Belongs to M5.

---

## 13. Security invariants

- `MOBILE_API_ENABLED` is dark by default.
- Production fails closed if `MOBILE_JWT_SECRET` is missing.
- JWT verification checks algorithm, signature, audience, issuer, version,
  scope, expiry, issued-at, jti, device id, and device-user ownership.
- Pairing codes are hashed, single-use, and rate-limited.
- Device revocation is checked on every mobile request.
- Local finance API runs only with `NODE_ENV=development` and
  `ZIPPP_LOCAL_FINANCE=1`, binds loopback, and refuses Vercel and CI.
- `escapeSheetText()` blocks formula injection.
- Append spend is user-namespaced (`scan:${userId}:${scanId}`).
- The photo path imports `mobile-auth`, never the Google-aware `request-user`.
- The sheet path imports no AI module.
- Telegram webhook uses a timing-safe secret and private-chat-only linking.
- Factory daemon binds loopback only; Host and Origin are checked.
- Factory LLM key lives in `tools/factory/.factory-key` or
  `ZIPPP_FACTORY_LLM_API_KEY` — never commit the key file.
- No secrets in logs, git, `NEXT_PUBLIC_*`, or user-facing copy.

---

## 14. Important code map

### Product (Next.js)

```text
src/
├── app/
│   ├── api/
│   │   ├── app-version/route.ts
│   │   ├── auth/
│   │   │   ├── pair/generate/route.ts
│   │   │   ├── pair/claim/route.ts
│   │   │   ├── devices/route.ts
│   │   │   ├── device/revoke/route.ts
│   │   │   ├── login|callback|logout|me/...
│   │   ├── extract/route.ts          # photo path; mobile-auth only
│   │   ├── sheets/append/route.ts    # sheet path; no AI imports
│   │   ├── sheets/{connect,map,workspace}/
│   │   ├── telegram/{link,webhook}/
│   │   ├── billing/balance/
│   │   ├── corrections/
│   │   ├── topup/*, paddle/*, doku/*, kasera/*
│   │   ├── local-finance/{route.ts,session,statement}/  # dev-only synthetic API
│   │   ├── spaces/**  scan/manual  cashflow/  billing/{plan,subscribe}
│   │   ├── wa/*                      # legacy WhatsApp; do not extend
│   │   └── admin/*
│   └── app/{snap,settings,topup}/
├── components/app/
│   ├── PairDeviceModal.tsx
│   ├── ConnectedDevices.tsx
│   ├── TelegramLinkPanel.tsx
│   └── screens/SnapScreen.tsx
├── lib/
│   ├── auth/{mobile-token,mobile-auth,request-user,pairing-store,device-store}.ts
│   ├── mobile/{config,scan-store}.ts
│   ├── telegram/{admin,bot,store,alerts}.ts
│   ├── google/{sheets,templates,workspace-store,sheet-safe,oauth,token-store,kv,crypto,drive-donation}.ts
│   ├── billing/{ledger,redis,config,kasera,orders,paddle,doku,referral,invites}.ts
│   ├── extract-pipeline.ts
│   ├── verify-receipt.ts
│   ├── local-finance/{service,statement}.ts  service.test.mjs
│   ├── space/{space-store,invite-store,ledger-store}.ts
│   ├── data-boundary.test.ts
│   ├── content.ts                    # parses spec/wording.txt
│   └── wa/*                          # archived channel
└── types/receipt.ts
```

**Missing product files called out by entities / audit:**

```text
src/lib/google/sheet-layout.ts   # FEAT-104 / Rev 2 — does not exist
src/lib/google/drive.ts          # FEAT-103 product proof. Does not exist.
src/lib/google/sheet-style.ts    # named in AGENTS.md. Does not exist.
```

### Expo app and local API

```text
apps/expo-compat/          # see section 8 for the folder map
scripts/local-finance-server.mjs
src/lib/local-finance/
.planning/                 # PROJECT, ROADMAP, STATE, phases/*/SUMMARY
```

### Software Factory

```text
tools/factory/
├── factory.config.json
├── PROGRESS.md  NOTES.md  README.md
├── scripts/{check,check-daemon,check-web}.sh
├── testdata/selftest/{trace-target.ts,ok.js}
├── daemon/          # Go module zippp-factory, package main
│   ├── main.go app.go config.go server.go hub.go watcher.go
│   ├── spec.go store.go rewrite.go eraser.go verifier.go
│   ├── llm.go thread.go          # post-M7 grooming
│   └── *_test.go                 # includes e2e_test.go
└── web/             # Vite React DaisyUI
    └── src/{App,state,useFactorySocket,components/*,lib/*}
```

### Scripts

```text
scripts/local-finance-server.mjs   # npm run local:api
scripts/setup-gsd.mjs
scripts/copy-expo-web.mjs          # npm run expo:web:copy
scripts/gen-android-strings.mjs    # historical; targeted deleted android/
scripts/eval.ts
scripts/grant.mjs
scripts/watch-logs.py
```

---

## 15. Repo doc layout (orientation only)

Listed so you do not recreate them or move `wording.txt`. Only `.planning/` is
current status. The rest is optional or historical.

```text
spec/
├── wording.txt                          # string table (edit when copy changes)
├── themes/03-zippp-software-factory/
│   ├── zippp-context-for-claude.md      <-- THIS FILE (contracts and orientation)
│   └── entities/{features,bugs,stories,diagrams,threads}/
├── themes/01-mvp/ …                     # human theme docs (optional)
├── themes/02-android-telegram-pivot/ …  # human theme docs (optional)
└── archives/                            # history; ignore for new work
tools/factory/                           # factory implementation
src/  apps/expo-compat/                  # product implementation
.planning/                               # current status (agents may read)
```

`wording.txt` must stay at `spec/wording.txt`. Theme reorg may still be
untracked in git; on-disk paths above are correct.

---

## 16. Zippp Software Factory (as built; no longer sets priorities)

### Vision

Local-first Product OS: markdown entities → Kanban / Design / Gap → verifier
against real TypeScript and Go. Factory **reads** product code; never edits
`src/` or `apps/`. GSD in `.planning/` replaced it as the execution workflow.

### Topology

- **State:** entity markdown on disk only. No factory DB.
- **Backend:** `tools/factory/daemon/` (Go module `zippp-factory`),
  `127.0.0.1:8080` only.
  - Index: `entities/{features,bugs,stories,diagrams}/**/*.md` only
    (not `threads/`, not prose specs, not `entities/README.md`)
  - Watcher: fsnotify/**kqueue** on macOS; add every dir; debounce ~150ms;
    **full rescan** each time (no incremental graph)
  - HTTP: `GET /healthz`, `GET /api/snapshot`, `GET /ws`
  - Host guard: only `127.0.0.1` / `localhost` / `::1`
  - Origin check on WS; empty Origin allowed (non-browser)
  - WS client→server: `resync`, `verify`, `groom_thread`, `groom_chat`
    (no `edit` — removed)
  - WS server→client: seq'd `snapshot`/`diff`/`verification*`; unseq'd
    `groom_*` / `error`
  - Verifier queue: size 32, dedupe, one worker; first scan never auto-verifies
  - LLM groom: DeepSeek-compatible chat; key from `.factory-key` or
    `ZIPPP_FACTORY_LLM_API_KEY`; threads at `entities/threads/<ID>.md`;
    lines starting with `DECISION:` become decision blocks
- **Frontend:** `tools/factory/web/` Vite + React 18 + Tailwind + DaisyUI + Mermaid
  - Tabs: Tasks | Design | Gap
  - Kanban: blocked band + `todo | groomed | in-progress | verify | done`
    (`groomed` = todo + required grooming checklist pass)
  - Detail: Spec / Diagram / Groom / Gap; starts collapsed; click-outside clears
  - Renderers: Mermaid, local eraser SVG ERD, simple `A -> B` flow, relation map
  - Debug panel
- **Removed:** Neovim bridge (`editor.go`, WS `edit`, config `editor`). Edit
  markdown in any editor; UI Spec tab is read-only.

### Binding factory decisions (do not reverse casually)

- On verify race (human changed status mid-run): keep status; store result with
  `wrote_status: false`; still broadcast so UI clears running.
- Omit `model` check when body has no eraser ERD entities.
- ERD field match is file-wide identifiers after entity name matches (`norm()`);
  fields are not scoped inside the declaration (known limit).
- Native `@eraserlabs/eraser-diagrams` packages 404'd; local SVG only.
- `test_command` runs as argv, no shell; deny `;|&<>$\`\n\r\\`; allowlist
  `npm npx node go ./gradlew ./android/gradlew`.
- Empty verification never passes.
- JSON arrays never null (always `[]`).
- Verification reports under `tools/factory/.reports/<ID>.json` (gitignored);
  not reloaded into UI memory on restart.

### Entity frontmatter

```yaml
---
id: FEAT-012
type: feature          # feature | bug | story | spec | diagram
title: Human title
status: todo           # todo | in-progress | blocked | verify | done
assignee: adit
relations:
  blocks: []
  implements: []
  depends_on: []
verification:
  target_files: []
  test_command: ""
  prod_endpoint: ""
---
```

### Verification engine (as built)

Trigger: entity **transitions into** `status: verify` (or appears already in
`verify` after the first scan). First startup scan never auto-verifies.
Manual Re-verify via WS only when status is already `verify`.

Checks in order:

1. **static** — if `target_files` non-empty: path safety, size ≤ 2 MiB, file
   contains `@implements <ID>` (comma lists allowed; exact id match).
2. **model** — if body has eraser ERD entities: every entity/field found via
   regex declarations in target files (`norm()` for plural/singular). Omitted
   entirely when there is no ERD (NOTES decision).
3. **test** — if `test_command` set: argv parse, allowlist first token, exit 0.
4. **prod** — if `prod_endpoint` set: HTTP(S) 200; if JSON has `ok`, require true.

`passed` = no failed check AND at least one passed check. Empty verification
never passes ("nothing to verify"). On pass, atomic status rewrite to `done`.
On fail, status stays `verify`; human fixes and clicks Re-verify.

### Run locally

```bash
cd tools/factory/daemon && go build -o ../bin/factory .
tools/factory/bin/factory -config tools/factory/factory.config.json
# other terminal
cd tools/factory/web && npm run dev
# open http://127.0.0.1:5173
tools/factory/scripts/check.sh
```

LLM key: `tools/factory/.factory-key` or env `ZIPPP_FACTORY_LLM_API_KEY`.
File is gitignored.

### Indexed entity backlog (stale, read 2026-11-22)

Statuses are copied from the entity files on 2026-11-22. **Stale:** most cards
describe the deleted Kotlin client or the old ROAD-001 sequence. They do not set
work. Use `.planning/ROADMAP.md`.

| ID | Status in file | Title | Note |
|---|---|---|---|
| FEAT-111 | done | Software Factory | still valid |
| DIAG-001 / ERD-001 / FLOW-001 | done | Design diagrams | pre-Expo |
| FEAT-900 | todo | Factory selftest fixture | |
| FEAT-113 | done | Space auth | Kotlin sign-in deleted; backend kept |
| FEAT-114 | done | Space membership model | backend kept |
| FEAT-102 | verify | Android review contract | Kotlin, deleted |
| FEAT-115 | verify | Notification capture | Kotlin, deleted; see M5 |
| FEAT-116 | verify | Assets and goals | backend kept; Kotlin screen deleted |
| FEAT-117 | verify | Fair-use subscription | backend kept |
| FEAT-118 | in-progress | Android web parity UI | Kotlin, deleted |
| FEAT-119 | todo | Bearer auth for sheet and device routes | backend, not built |
| FEAT-120 | todo | Android Home dashboard | Kotlin, superseded by Expo Home |
| FEAT-103 | todo | Photo proof via Drive | M4 |
| FEAT-104 | todo | Month tabs and daily totals | M4 |
| FEAT-105 / FEAT-106 | todo | Sideload OTA / Play updates | Kotlin, superseded |
| FEAT-107 / FEAT-108 | todo | QR pairing / offline queue and EXIF | Kotlin, reassess in M5 |
| FEAT-109 | blocked | Update rollout plan | stale |
| FEAT-110 | blocked | Enable mobile in Production | do not enable |
| FEAT-112 | blocked | Android full app umbrella | superseded |
| STORY-101 | blocked | Legacy end-to-end device test | superseded |
| STORY-102 | todo | Space device proof | Kotlin gate, superseded |

Threads (not Kanban cards): `entities/threads/`.

---

## 17. Verification commands

```bash
# Root web and backend
npm test                      # includes the local finance HTTP tests
npx tsc --noEmit
npm run build
npm run test:local-api        # local finance HTTP tests only

# Expo app
npm test --prefix apps/expo-compat
npm run typecheck --prefix apps/expo-compat   # regenerates copy first
npm run export:web --prefix apps/expo-compat

# Local API and Android emulator
npm run local:api
npm run android:local --prefix apps/expo-compat

# Maestro (see apps/expo-compat/.maestro/README.md)
maestro --device emulator-5554 test apps/expo-compat/.maestro/activity-empty.android.yaml

# Software Factory
tools/factory/scripts/check.sh
```

Results at this snapshot (2026-11-22): see section 11. Root 121 of 122 pass,
Expo 23 of 23 pass, both typechecks pass. Build, web export, and Maestro were
not run. Gradle commands for the deleted Kotlin project are in the appendix.

---

## 18. How an agent should work

1. Read `.planning/STATE.md`, `ROADMAP.md`, and `PROJECT.md`, then this file,
   plus the code you will change. `.planning/` wins on conflict.
2. Run `git status` and `git branch --show-current`. Do not assume clean.
3. Do not touch Production or Preview env. Keep `MOBILE_API_ENABLED` off in
   Production. Use synthetic local data only.
4. Do **one** task: the next item in `.planning/STATE.md`.
5. Edit `spec/wording.txt` for any user-visible string, then regenerate Expo
   copy (`node apps/expo-compat/scripts/generate-copy.mjs`, or any script that
   runs it).
6. If you change a contract, update **this file** in the same change.
7. Run the gates in section 17 that the task touches. Report exact results.
8. Do not say "done" if a gate fails. Keep compile, mock success, device proof,
   authenticated integration, and production readiness separate.
9. Do not stage, commit, or push unless the owner asks. Never `git add -A`.
10. Never print secrets, `.env`, tokens, Preview bypass, or `.factory-key`.

### Hard implementation rules

- Use `resolveRequestUser` / `requestUser` for dual auth where mobile is allowed.
- Pass explicit `userId` to Google helpers.
- `/api/extract` → `mobile-auth` only; never `request-user`.
- `/api/sheets/append` → no AI module imports.
- `escapeSheetText()` on every text cell; no client formulas.
- Spend idem: `scan:${userId}:${scanId}`. If you touch billing, fix the
  `refundScan` key mismatch: delete the same key you spend with.
- Billing constants stay in `src/lib/billing/config.ts`.
- Map server error codes to wording keys. No purchase CTAs in the app.
- No hardcoded UI copy outside `wording.txt`.
- Keep React DOM behavior in `.web` platform files.
- Never add native billing or IAP (DEC-002). Do not restore the Kotlin project.
- Review before acceptance. Unknown receipt fields stay empty.

---

## 19. Roadmap and current work

Status from `.planning/STATE.md` and `.planning/ROADMAP.md` (2026-11-22).
`ROADMAP.md` has the detail and acceptance criteria.

| Milestone | Status |
|---|---|
| M0 GSD adoption | Done (`.planning/onboarding/SUMMARY.md`) |
| M1 Local financial vertical slice | Done (LOCAL-01 to 06) |
| M2 Brand v3 | Done (BRAND-01, BRAND-02, UI-01) |
| M3 Application workflows | In progress. 9 of 10 plans complete |
| M4 Real data integration | Not started |
| M5 Native capabilities | Not started |
| M6 Marketing powerhouse | Not started |
| M7 Release hardening | Not started |

Open M3 items:

1. **Screen comparison follow-ups.** Plan 03-09 compared all 18 screens at both
   sizes and is marked complete. It recorded open deviations: cash flow
   navigation, transaction date editing, and the Settings layout. See
   `apps/expo-compat/design/SCREEN-PARITY.md`.
2. **Unpaid scheduled payments (03-10, APP-10).** Open and edit an unpaid
   scheduled payment from Cash flow. The upcoming total changes, no transaction
   is created, and Mark paid stays a separate action. This is the next task in
   `STATE.md`.

Keep review, authorization, billing, user/Space isolation, and production
release gates intact.

---

## 20. What not to invent

- `.planning/` and the code may be read for context. Other `spec/**/*.md` files
  are optional history, not instructions.
- Do not assume WhatsApp is live. Legacy `src/lib/wa/` only.
- Do not assume month tabs, Drive proof, real Sheets sync, device proof, or
  production readiness. Local mock success is not any of these.
- Do not restore the Kotlin `android/` project or follow its old tasks.
- Do not delete or replace `apps/expo-compat/android/`.
- Do not scaffold a new Software Factory. It exists under `tools/factory/`.
- Do not propose a second ledger. User Sheets is the ledger. Local SQLite is
  test data. Also no full accounting, inventory, payroll, tax, BSP, or WA blast.
- Do not move extraction, credits, or append into the client.
- Do not hardcode UI copy outside `wording.txt`.
- Do not add purchase flows or native billing to the app (DEC-002).
- Do not put factory state in a database.
- Do not trust the browser or app for entitlement or admin.
- Do not market resto, sales, or reimbursement mills as ICP.
- Do not label Spaces or collaborators "family" (DEC-001).
- Do not add Accessibility-service bank scraping (DEC-004).
- Do not join the photo path with Google code, or the sheet path with AI code.
- Do not make production, Preview, real Google, or paid extraction calls in the
  local workflow.

---

## 21. Glossary

| Term | Meaning |
|---|---|
| Zippp Space | Shared personal finance context (DEC-001). Collaborators are **mates**, never "family". |
| Fair-use % | Subscription usage meter (DEC-002). Shown on web and Android; checkout web-only. |
| NLS | Android **Notification Listener Service** for opt-in spend prompts (DEC-004). M5; needs custom native code in Expo. |
| GSD | The planning workflow in `.planning/`: discuss, plan, execute, verify. |
| Local API | Development-only synthetic finance API on `127.0.0.1:4318` (section 7.16). |
| DIR / DEC / ROAD | Direction, decision, and roadmap entity cards under `entities/`. Reconciled in `.planning/PROJECT.md`, which wins. |
| SoR | System of record. The user's Google Sheets is the canonical accepted ledger. |
| `Terima` | Accept. Legacy code: spends 1 credit and appends. |
| `Ubah` | Edit. User attestation over extracted values. |
| `Buang` | Discard. Zero charge (legacy: zero credits). |
| Hard flag | Missing/ungrounded/arithmetic issue that blocks Accept. |
| Soft flag | Low-confidence or row-mismatch warning that does not block. |
| Scan id | Server-issued id for one extraction/append attempt. |
| Lot (legacy) | Prepaid credit grant with 30-day expiry; replaced by fair-use subscription (ROAD Phase 6). |
| Credit (legacy) | 1 credit = 1 Terima in current code; not the north-star monetization model. |
| Play billing posture | No IAP / no checkout on Android (DEC-002). Not a legal category label. |
| Sideload | Direct APK distribution from GitHub Releases. |
| Play flavor | Play-distributed build with no GitHub APK installer. |
| Factory entity | Markdown file with YAML frontmatter under indexed entity dirs. |
| Trace ID | `// @implements FEAT-012` marker for static verification. |
| Preview bypass | Vercel protection token used only by the test APK. |
| Groomed column | Kanban lane for `todo` cards that pass required grooming checks. |
| Groom thread | `entities/threads/<ID>.md` chat log; `DECISION:` lines are binding unless superseded by DEC cards. |
| Live vs planned | Design-view split in DIAG/ERD/FLOW entities. |
| Rev 2 | 2026-10 MVP audit: month tabs, daily block, Drive proof, ops UI. |

---

## 22. Final state summary

- The app is Expo under `apps/expo-compat/`. The Kotlin project is deleted.
- GSD in `.planning/` is the workflow and the source for status.
- M0, M1, and M2 are done. M3 is in progress with 03-10 (unpaid payment edit)
  next, plus the screen deviations recorded by 03-09.
- All current work uses synthetic local data and mock extraction.
- User Sheets is the eventual canonical ledger. Drive holds receipt files.
- Backend contracts in section 7 are kept. The refund key mismatch remains.
- Local gates 2026-11-22: root 121 of 122 (local finance test file does not
  load), Expo 23 of 23, both typechecks pass.
- Production mobile stays dark. Worktree is dirty; protect it.

---

## 23. Document maintenance

When reality changes:

1. Bump **Snapshot** and the "What changed" list.
2. Keep sections 2, 10, 11, and 19 aligned with `.planning/STATE.md` and
   `ROADMAP.md`. Do not copy detail that `.planning/` already holds.
3. If a contract changes in code, update section 7 in the same change.
4. Do not make other `spec/` markdown required reading. `.planning/` and code
   are the only other sources agents may need.
5. Keep historical material in the appendix and say clearly that it is not an
   instruction.

---

## Appendix. Historical: Kotlin android/ (deleted 2026-11-20)

**This appendix is not an instruction.** The root `android/` Kotlin project was
deleted at the owner's request on 2026-11-20. Nothing below describes the
current app or current work. It is kept so past decisions and evidence can be
understood. The Play billing constraints (no IAP, no purchase CTA, map error
codes) still apply to the Expo app through DEC-002 and section 3.

### A.1 Former Android app section

**Product (DEC-003):** first-class Zippp Space client — same capabilities as web
except payment (DEC-002). Auth target: Google + magic link (FEAT-113). Proactive
capture via **Notification Listener Service** (DEC-004); Accessibility scrape is out.

#### Play billing constraints (DEC-002; binding on all flavors)

Goal: no Play Billing / IAP; checkout stays on the web (strategy, not a legal guarantee).

- **No** IAP, pricing screens, credit packs, or checkout on Android.
- **No** anti-steering CTAs ("buy on website", "upgrade at zippp.link", etc.).
- **Legacy pairing build:** no in-app registration until FEAT-113; entry is 8-char code only.
- Copy uses **"kuota scan" / "sisa scan"** (legacy credit meter) or fair-use **%**
  after FEAT-117 — never kredit, saldo, Rp, $ on Android.
- **Never** render raw server error strings. Map codes (`NO_CREDITS`,
  `GOOGLE_RECONSENT`, `DEVICE_REVOKED`, …) to wording keys.
- Zero quota UI: neutral status + **Muat Ulang** + **Bantuan** only.
  No purchase link, no "hubungi admin untuk membeli".
- Telegram low-credit alerts: informational only, no purchase URL.
- Do not add Android top-up or Play Billing — DEC-002 forbids it (FEAT-112 parked).

#### Build

- Gradle 8.9, AGP 8.7.2, Kotlin 2.0.21
- `compileSdk 35`, `targetSdk 35`, `minSdk 26`
- JDK 21 for Gradle, Java 17 bytecode
- Flavors:
  - `play`: no GitHub APK install, no `REQUEST_INSTALL_PACKAGES`; future Play IAU
  - `sideload`: `REQUEST_INSTALL_PACKAGES`; future GitHub OTA via `/api/app-version`

#### Current app flow (as built today, device run pending)

```text
MainActivity
  -> token in SecureTokenStore?
     no  -> SignInScreen (Google, magic link, or pairing code)
     yes -> CameraScreen (capture, inline draft strip)
              -> POST /api/extract -> draft in BatchStore
              -> ReviewScreen as an overlay (ops, line edits, flags, corrections)
                 -> Accept -> send queue -> POST /api/sheets/append
                 -> Delete -> discard
            Settings -> quota, notification capture, sign out
            Space    -> members, invites, assets, goals
            Manual   -> POST /api/scan/manual
```

#### Target app flow (FEAT-118, FEAT-120; specs in `android-spec/`)

```text
Sign in -> sheet check (grant, choose, create) -> HOME (main dashboard)
HOME: today and last spending read from the user's Sheet, Sheets card, quota bar,
      Space card, drafts card, Scan and Manual buttons
  Scan   -> Capture (back always returns Home) -> Review sheet -> send queue
  Manual -> Manual entry (Home only, not on Capture)
  Space card -> Space (also linked from Settings; back returns Home)
  gear   -> Settings
Header on every screen except sign in and sheet choose: wordmark, Home (not on Home),
Settings (not on Settings). No credit pill on Android (DEC-002).
```

Per-screen Android specs live in `android-spec/` (index in the FEAT-118 card). FEAT-118
is rebuilding the chrome and screens to match the web (web is the visual reference).
Built and compiling: tokens, `Shell.kt`, header, Settings quota, Space, Capture and
Review rewrite from the earlier plan. Not built: the Home dashboard (FEAT-120), the
bearer sheet and device routes with the Google grant (FEAT-119), and the screen
changes listed in `android-spec/02` to `07`. Button heights follow the canonical table
in `android-spec/01` section 3.

`ApiClient`: claim, extract, append. Preview builds may send a Vercel bypass
header — keep that APK private.

#### Token storage

- Android Keystore AES-256-GCM; ciphertext in private prefs.
- `allowBackup=false`. No token in logs.

#### Target Android capabilities (not all shipped)

| Capability | Status |
|---|---|
| Pairing code claim + JWT | Done (Preview verified) |
| CameraX capture | Done |
| Review Terima/Ubah/Buang | Partial (merchant/total only) |
| Hard-flag block + ack | Partial |
| Template ops + line-item Ubah + corrections | FEAT-102 |
| QR pairing + steady / auto-snap | FEAT-107 |
| Photo proof upload | FEAT-103 |
| Offline queue + EXIF strip | FEAT-108 |
| Sideload OTA (SHA-256 + signer + PackageInstaller) | FEAT-105 |
| Play In-App Updates | FEAT-106 |
| Space device E2E proof (ROAD gate) | STORY-102 |
| Legacy companion E2E (parked) | STORY-101 |
| Production mobile enable | FEAT-110 (blocked on STORY-102) |

### A.2 Former Android code map

```text
android/app/src/main/java/link/zippp/app/
├── MainActivity.kt                 # token? PairingScreen : CameraScreen
├── data/{Models,ApiClient,SecureTokenStore}.kt
└── ui/{pairing/PairingScreen,camera/CameraScreen,review/ReviewScreen,theme/Theme}.kt
```

### A.3 Former Android build targets, test APK, and status

- Build targets (decided 2026-11-05): Debug `link.zippp.app.debug` pointed at
  Preview unless `ZIPPP_API_BASE_URL` overrode it. Release `link.zippp.app`
  pointed at `https://www.zippp.link` and never carried a bypass header. Local
  emulator used `http://10.0.2.2:3000`.
- Test APK: `android/app/build/outputs/apk/sideload/debug/app-sideload-debug.apk`,
  about 34 MB, debug-signed, `1.0.0-preview2-sideload`, Preview bypass header
  inside. Pairing was confirmed on a real device. Capture, review, and append
  were never confirmed end to end. Keep any copy private.
- Kotlin status at deletion: FEAT-113 sign-in, FEAT-115 notification capture,
  FEAT-116 Space screen, FEAT-117 usage line, and FEAT-118 slices were built and
  compiled without device runs. STORY-102 device proof never passed.

### A.4 Former Gradle commands

```bash
npm run android:strings   # npm script no longer exists

cd android
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
./gradlew :app:assembleDebug

# Phone build against Preview (values came from Vercel, never commit them)
ZIPPP_API_BASE_URL=https://preview.zippp.link \
ZIPPP_VERCEL_BYPASS=<automation bypass value> \
ZIPPP_GOOGLE_SERVER_CLIENT_ID=<production Web client id> \
./gradlew :app:assembleSideloadDebug
./gradlew :app:compilePlayDebugKotlin :app:compileSideloadDebugKotlin
```

Last recorded results (2026-10-24): `npm test` 43 passing, factory web tests 59
passing, `assembleDebug` passed for play and sideload at that time.
