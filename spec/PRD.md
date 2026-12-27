# ZIPPP product requirements

**ZIPPP helps people feel more at ease with everyday money.**

**Revision v1.1 · Implementation target.** Phase 08 is building the approved design locally. This document does not record a release approval.

**Product owner reading guide:** Start with the one-page overview and the release status. Use the contents list to jump to a topic. Each section starts with the decision or rule; the tables below it preserve the requirement IDs and implementation detail. Suggestions and unanswered questions are labeled. This document uses short paragraphs, descriptive headings, plain system typography, and text alternatives for diagrams.

ZIPPP is a **personal financial wellbeing platform**: a private place to understand everyday money without the work of budgeting. The marketing site is separate.

> **Data rule:** **Your Sheet holds accepted financial records. Your Drive holds receipt photos.** ZIPPP operational storage is not a second authoritative personal ledger.

<!-- prd:color-key -->

## Navigate this page

Tables wider than the screen can scroll horizontally. Focus a table region to scroll it with the keyboard; its column headings remain available. Figures reflow on narrow screens. System drawings have a text equivalent and a keyboard-operable full-size view.

- [Start here: product, decisions, and release status](#1-start-here)
- [Goals, scope, and success measures](#2-goals-scope-and-success-measures)
- [People and complete journey map](#3-people-and-complete-journey-map)
- [End-to-end user flow](#4-end-to-end-user-flow)
- [Receipt approval swimlane](#5-receipt-approval-swimlane)
- [Product requirements F1–F9](#6-product-requirements)
- [User stories US-01–US-69](#7-user-stories-and-acceptance-criteria)
- [Screens, routes, and the 30-screen prototype map](#8-screens-and-routes)
- [System design, data, and API contracts](#9-system-design-data-and-api-contracts)
- [Design system](#10-design-system)
- [Security, privacy, reliability, and accessibility](#11-quality-requirements)
- [Billing and analytics](#12-billing-and-analytics)
- [Evidence, release gates, and risks](#13-evidence-release-gates-and-risks)
- [Open decisions](#14-open-decisions)
- [Feedback: Money, Cash, and restarting](#feedback-money-cash-and-restarting)
- [Feedback sketches](#sketches-for-discussion)
- [Glossary and references](#15-glossary-and-references)

## 1. Start here

> **Guide:** **Start at Home to check balances, spending, and upcoming bills.** Receipt scanning is one way to record an expense.

### What ZIPPP does

Rani can check what she’s spent and see **what’s left after bills** until payday. The estimate uses the bills she’s added. That helps her decide whether she can set money aside. If she notices a mistake, she can correct the entry. ZIPPP does not connect to bank accounts or scrape banking notifications.

V1.1 should make it easier to **start tracking again** after missing a few weeks. The [interactive v1.1 prototype](../apps/expo-compat/design/ZIPPP-Prototype-v1.1.html) shows how counting the cash in your wallet can bring the balance up to date without inventing missed purchases. Connected adjustment writes are not available until the workbook and retry safeguards pass verification.

Optional coaching and wellbeing check-ins stay separate from the ledger and don’t score anyone’s finances. Rani and all amounts are illustrative.

[Figure: From Today to the money decisions that matter](diagrams/rendered/atlas.html#fig-prototype-home)

- A **personal Google Sheet** is the accepted financial ledger.
- A **personal Google Drive** stores receipt photos.
- A **Space** can hold shared assets and goals in separate server records. It is not a shared personal transaction ledger and does not grant access to members’ private Sheets or Drives.
- Local fixtures are synthetic development data. They are not a production ledger.
- Billing and credits remain server-authoritative, use existing contracts, and are Web-only. Native billing is not allowed.

[Figure: From everyday money to records you own](diagrams/rendered/atlas.html#fig-ecosystem)

### Current decisions

| Decision | Current direction |
|---|---|
| Product | Build the v1.1 design in the existing app. Expo + React Native + Tamagui remain the app stack; the existing **Next.js API** remains the backend. Product work is local first. |
| Receipt scanning | The owner included the existing DeepSeek-assisted receipt reader in this production release’s scope. It must prefill an editable draft and pass connected Preview verification before release. This updates the earlier manual-review-only scope; channel approvals still apply. |
| Registered users and credits | All registered users get the **same feature set** on an approved channel. Invitations control entry to the pilot, not which features a registered user gets. The existing server-authoritative Web credit rules apply to OCR for everyone, including invited users. No pilot-only exemption, new pricing, or native checkout. |
| First release order | Invite-only Web beta first. Android can follow only after its signed-build and physical-device gate. Web does not wait for Android. |
| iOS | Deferred by owner. No iOS release date is promised. |
| Public launch | Not authorized. A public Web release requires OAuth, hosting, storage, support, deletion, rollback, and owner-approval gates. |
| Production mobile | Remains disabled. Do not change this flag as part of local or Preview work. |
| Data ownership | User Sheet is the **canonical** accepted personal ledger; user Drive owns receipt files. ZIPPP cache is disposable and user/Space/workbook-scoped. |
| Marketing | Do not advertise an app feature until its journey passes the gate for that channel. No public CTA to a private Preview. |
| Product wording | All user-visible strings come from `spec/wording.txt`; do not invent replacement copy in code or this PRD. |

### Evidence status at the time of this PRD

| Evidence level | What is known | What it does not prove |
|---|---|---|
| Local fixture | M1/M3 synthetic flows, deterministic mocks, and app states passed their recorded local gates. | Real Google access, a connected account, production persistence, or release readiness. |
| Connected development | M4 used a dedicated test account for Sheet/Drive journeys on Web and Android development builds. The audit accepts a personal-only Sheet ledger. | A release binary, broad cohort access, live receipt approval, or live statement import. M4 did not prove those last two journeys. |
| Local Web candidate | SHIP-01 and plan 07-03 are recorded complete in current planning. | Approved HTTPS Preview or permission to invite beta users. |
| Invite-only Web | SHIP-02 is not yet cleared in the planning record. Cross-instance write safety, account/workbook-bound retries, cache/preview invalidation, approved HTTPS Preview evidence, and rollback evidence remain gates. | Beta invitations. A process-local lock is not proof of multi-instance safety. |
| Android | SHIP-03 is not yet cleared. A signed, non-debuggable build must pass on a physical phone against isolated Preview. | Production mobile enablement or Play distribution approval. |
| Public Web | SHIP-04 public-channel conditions and separate owner approval remain required. | Public rollout. |

**Keep these concepts separate:** prototype interaction, local fixture success, connected-development evidence, signed-device evidence, authenticated Preview evidence, and release readiness are different claims. A deployed OCR endpoint does not prove the connected app’s review and approval journey.

### Product principles

| ID | Principle | Practical rule |
|---|---|---|
| P1 | Personal records stay **user-owned**. | **Accepted personal transactions** are in the user’s Sheet; receipt photos are in the user’s Drive. |
| P2 | The user confirms financial facts. | Do not silently accept extraction or fabricate fields. Unknown receipt values stay empty. |
| P3 | Clear and calm. | No hype, shame, financial-health score, or em dash in product copy. |
| P4 | Fail visibly and safely. | Never replace failed data with example balances or zero. Do not silently fall back to a less durable store. |
| P5 | Prove the advertised path. | A feature is marketed only after its channel-specific gate passes. |
| P6 | Protect the boundaries. | Server enforces identity, ownership, user/Space scope, entitlements, admin permissions, and idempotency. |

## 2. Goals, scope, and success measures

> **Requirement:** **Prove that accepted records match the user’s Sheet after reload.** User confirmation, isolation, and exactly-once financial effects are requirements, not proposed metrics.

### First-release goals

| ID | Goal | Evidence required |
|---|---|---|
| G1 | An invited tester can set up a workbook without staff help. | S1 passes in approved Preview with a dedicated test account. |
| G2 | A confirmed amount in Activity **matches the Sheet after reload**. | Reconciliation journey and read-back pass. |
| G3 | No transaction is lost, duplicated, saved without confirmation, or shown to the wrong person. | Two-writer, same-operation retry, account-isolation tests pass (SHIP-02). |
| G4 | A user can disconnect without losing files. | S6 passes: **Sheet rows and Drive photos remain** after unlink. |
| G5 | Android passes its own release gate without delaying Web. | Signed, non-debuggable build succeeds on a physical phone (SHIP-03). |

### Scope by capability

| Capability | Invite-only Web beta | Android only after its gate | Not in first-release scope |
|---|---|---|---|
| Access | Google sign-in, Web session, logout | System-browser sign-in and device-bound return; revoke where verified | Magic link as primary sign-in |
| Workbook | Explicitly select or create a compatible Sheet the user owns; reconnect; disconnect | Same connected ledger after signed-device proof | Shared Sheet ledger |
| Money entry | Manual income and expenses; account balances | Same connected tasks after gate | Mandatory budget, bank sync, open banking, notification scraping |
| Receipts | Drive photo and existing OCR prefill, then manual review and explicit approve/defer/discard, after direct Preview proof | Camera/gallery and OCR-assisted review only after signed physical-device proof and the separate channel decision | New OCR providers, automatic expense acceptance, or reuse of the old append path |
| Statements | CSV/XLSX preview and selected import after direct Preview proof | Same only after physical-device proof | Bank PDF or unreviewed import |
| Corrections | Edit and confirmed undo | Same after gate | Silent deletion of Sheet rows |
| Existing secondary features | Only when the relevant journey is tested and approved for beta claims | Only when the relevant journey is tested on release Android | No assumption that all local features are beta scope |
| Visual parity | Keep the existing Expo app and Brand v3 direction | Same app and native host | Full parity with the 30-screen HTML prototype is not a first-release gate |
| Billing | Existing Web checkout/order path only if approved; do not direct testers to buy unavailable functionality | No native checkout | New prices, new billing model, native purchases |
| Notifications | Explain unavailable on Web | Opt-in local bill reminders only | Push service, notification listener, payment notification capture |
| Platform | Invite-only Web first | Signed Android build separately | iOS release, iOS gate, or date |

### Stop-ship conditions

> **Stop-ship:** **No lost or duplicate entries, no unconfirmed writes, and no cross-user exposure.** Stop the release if ZIPPP loses a confirmed entry, records one twice, writes without user confirmation, shows one user’s data to another, or presents sample balances as connected-account facts. OCR prefill and its **manual fallback** must be proven through the connected receipt journey before releasing it; a deployed extraction endpoint alone is not proof.

### Proposed success metrics

All targets below are **suggestions, not owner-approved goals**, except the zero-tolerance integrity items.

| Metric | Definition | Proposed target | Measurement rule |
|---|---|---|---|
| Activation | Testers finishing login, Sheet selection/creation, and first account | Owner to set | `onboarding.complete`; no amount |
| First record | Active testers saving one transaction in first 24 hours | Owner to set | Command type only |
| Week-two return | Tester opens on days 8–14 | Owner to set | Session event |
| Ledger integrity | Lost, duplicated, or wrong-workbook transactions | **0; hard requirement** | Reconciliation and incident reports |
| Cross-user exposure | Any user data shown to another user | **0; hard requirement** | Isolation tests and incident reports |
| Task completion | Main journey completion in EN/ID without mouse | Owner to set | Usability sessions |
| Error recovery | Recovery from invalid amount, permission denial, empty inbox, stale data | Owner to set | Usability sessions |

## 3. People and complete journey map

> **Evidence:** **Illustrative, not observed research.** All named people and amounts are illustrative. The emotional curve is a **hypothesis**.

### People

| Person | Needs | Boundaries |
|---|---|---|
| Rani, primary | 27-year-old private-sector employee in Jakarta. Uses cash for lunch/parking, e-wallet for ride-hailing, and a bank for salary/bills. Uses a mid-range Android phone and office laptop. Stopped two budgeting apps after three weeks because of bookkeeping overhead. Wants to know money left until payday (salary on the 25th) and remember utility bills. | Fears data exposure, bank-password requests, and mismatched balances. Quote: “I just want to know where my lunch money goes.” |
| Dimas, invited Space mate | Wants to see and update permitted household assets/goals. | Must not see Rani’s personal transactions, Sheet, or Drive. Use “Space” and “mate,” not a default “family” label. |
| ZIPPP operator | Manages beta invites, support, and existing credit grants/orders. | Admin server routes only; non-admin receives 404. Operator does not read user Sheets or Drives; sees operational metadata only. |
| Invited tester | Uses a dedicated test account and invented amounts. | Do not ask them to buy credits for a feature that is not available. |

### Journey map

Select a screenshot in the map for its actual prototype tap path and how it differs from Expo. The phase details below show the intended product journey, including steps the prototype only simulates or leaves out.

[Figure: The 11-stage journey](diagrams/rendered/atlas.html#fig-journey)

[Figure: 1–3 · Start](diagrams/rendered/atlas.html#fig-journey-start)

[Figure: 4–6 · Record and check](diagrams/rendered/atlas.html#fig-journey-record)

[Figure: 7–9 · Plan and share](diagrams/rendered/atlas.html#fig-journey-plan)

[Figure: 10–11 · Top up or leave](diagrams/rendered/atlas.html#fig-journey-leave)

| Stage | User goal and action | Touchpoint | Emotion / pain point (hypothesis) | Product response and success evidence |
|---|---|---|---|---|
| 1. Discover | Decide what ZIPPP does and whether it is safe. | `zippp.link`, `/id`, invite link `/?invite=<code>` | Curious, cautious about storage and bank access. | Explain user-owned Sheet/Drive and no bank login. Marketing mentions only gated channel features; no public Preview CTA. |
| 2. Sign in | Use Google instead of creating a password. | `/rn`, Google consent, `/api/auth/login`, `/api/auth/callback`; Android system browser and one-time handoff | Concerned by OAuth scopes; may deny or see incomplete consent. | Explain `drive.file` before redirect. Denial/incomplete consent stays at sign-in; never substitute a sample account. |
| 3. Set up | Start with own balance without building a workbook. | Welcome, Initial setup, `/api/ledger/setup` | Unsure which Sheet to choose; fears overwrite or duplicate creation. | List only compatible owned Sheets; create only after explicit action. A lost create response finds the same workbook. |
| 4. Record | Record a Rp20,000 lunch quickly; or capture a receipt and review later. | Home, Expense/Income, Capture, `/api/ledger`, `/api/receipts/file` | In a hurry; camera could fail. | Positive whole-rupiah validation; cancel writes nothing. A photo does not affect balance. Offer manual entry when camera is unavailable. |
| 5. Review | Confirm merchant, date, amount, and account from the receipt. | Inbox and Receipt Review | Focused; receipt may be blurry. | Unknown values remain blank; “Save for later” retains a pending draft; approval produces one expense. |
| 6. Monitor | Check current position and reconcile against Google Sheets. | Home, Activity, transaction detail, Accounts | Relief if values match; anxiety if stale or inconsistent. | Show last-check time; first-load failure says unavailable with Retry; later failure marks old values stale. Home, Activity, and Sheet agree after reload. |
| 7. Plan | Set payday cycle, bill forecast, reminders, or savings contribution. | Cash flow, Bill, Goal, Android local reminder | Wants to remember due dates and know remaining money. | Scheduling changes forecast only; “Mark paid” writes once. Reminder is opt-in, local, and never proof of delivery. |
| 8. Correct | Move an entry from e-wallet to Cash or fix amount. | Activity search/filter and transaction detail | Fears totals will break. | Show saved amount/date/account first; stale versions are rejected and refreshed. Old account is credited and new account debited. |
| 9. Share | Create a Space and invite Dimas. | Settings, Space, `/join`, `/api/spaces/*` | Cautious about exposing private activity. | Explain access before invite. Server checks membership and role for every Space action. Personal Sheet/Drive stay private. |
| 10. Top up | If approved, add credit for an available paid Web feature. | Web `/topup`, `/api/topup/*`, `/api/billing/balance` | Worries about charges and uncertain payment. | Server-confirmed payment only; cancel/unconfirmed means no grant. Beta testers are not sent to buy credits for unavailable features. |
| 11. Leave | Disconnect, log out, or request account deletion. | Settings, `/api/sheets/disconnect`, `/api/auth/logout`, privacy/help | Fears losing records. | Explain Sheet rows and Drive photos remain. Clear only matching user/workbook cache and previews. The next user sees no prior totals or pending writes. |

**Moments of truth:** **Google consent** is understandable; first saved balance matches the Sheet; a lost approval response does not duplicate the expense; a repeated statement import flags duplicates; disconnect leaves the user’s original files intact.

### Suggested journey signals

These are source-PRD suggestions, not owner-approved targets. Do not collect financial payloads to measure them.

| Journey stage | Possible signal |
|---|---|
| Discover | Click from landing page to sign-in |
| Sign in | Consent success / sign-in attempts |
| Set up | Time from consent to first Home |
| Record | Time from opening entry form to confirmed save |
| Review | Receipts approved / captured and median review delay |
| Monitor | Home opens per active user/week |
| Plan | Bills scheduled per active user |
| Correct | Corrections / saved transactions |
| Share | Spaces with at least two members |
| Top up | Completed Web orders |
| Leave | Data-loss support tickets; proposed target zero |

## 4. End-to-end user flow

> **Guide:** **Start at Home, then follow the task that matters.** The entry flow explains how a first-time user gets a confirmed workspace; the paths below show where they can go next.

[Figure: Where to go after Home](diagrams/rendered/atlas.html#fig-home-paths)

For a first visit, sign-in and workbook setup establish the workspace before Home can show confirmed records.

[Figure: From public site to a confirmed Home](diagrams/rendered/atlas.html#fig-entry)

**Navigation:** Marketing routes are `/` and `/id`; connected app is `/rn`; `/demo` is preview/local-fixture/connected UI mode; `/join`, `/space`, `/topup`, legal routes, and admin routes are separate. App navigation uses mobile bottom tabs and a wide-screen sidebar. Back button, Escape, and browser navigation remain available. Do not make gestures, animation, or a prototype workbench index necessary to complete a task.

### Task-by-task paths and branches

| Path | User sequence | Decision / recovery | Data outcome |
|---|---|---|---|
| F1 sign-in/setup | Landing → Atur keuanganku → Google → consent → return → choose/create Sheet → first account → Home. Android opens system browser and uses verifier-bound one-time handoff. | Denied/incomplete consent stays at sign-in. Existing workbook is reattached, never replaced. Uncertain create uses same create-once claim. Initial read failure shows Retry, not sample data. | No session before valid identity/consent. Only an explicit Sheet selection/create binds a workspace. |
| F2 manual entry | Home → Add expense or Record income → amount, description, optional category, account, date → Save. | No account routes to setup. Cancel writes nothing. Invalid amount/date/description keeps form open. Lost response remains pending and retries same key. | Server validates safe integer, account ownership, date, and RAW string; returns **confirmed snapshot**. |
| F3 receipt | Capture → camera/gallery permission → photo → strip EXIF → upload once to Drive and use the existing receipt reader → pending Inbox with editable prefill → approve, save for later, or discard. | No camera offers manual entry; permanent denial offers Open settings; gallery remains available. Unreadable or failed extraction falls back to manual review. Approve & next still requires **one approval per receipt**. Retry reuses upload ID and approval key. | Neither the photo nor OCR changes the balance. Approval links one receipt to one expense. Defer/discard has no expense. |
| F4 statement | Activity → choose destination account → choose CSV/XLSX → preview valid/invalid/duplicate rows → select new valid rows → confirm. | Over 256 KiB/100 rows or PDF rejected. Empty selection explains no rows. Expired or changed duplicate preview must be reviewed again. Closing preview writes nothing. | Server rechecks account, date, direction, amount, normalized description, and duplicate key before confirmed import. |
| F5 correction | Activity/search/filter → transaction detail → review saved values → edit with `version` or confirm undo. | No result offers clear filters. Missing row returns to Activity. Stale version is rejected, then reload and retry. | Correcting account reverses old debit and applies new debit. Undo reverses once after confirmation. |
| F6 plan/move money | Accounts → transfer; Cash flow → create/edit unpaid bill; bill detail → choose account and confirm paid; Goal → contribute. | Transfer requires different accounts and sufficient funds. Stale bill version is rejected. Web reminder control explains unavailable; Android asks permission. | Transfer/savings contribution are not spending; unpaid bill is forecast only; Mark paid creates one expense and next monthly bill once. Reminder is local, 09:00, and not delivery evidence. |
| F7 preferences/Space/billing | Settings → language/coaching/check-in/Space/invite/top-up. Invitee signs in and accepts `/join`. | Server checks membership/role every action. Top-up is Web only; canceled/unconfirmed payment grants nothing. Beta top-up visibility remains an owner question. | Preference/check-in changes do not alter ledger. Space records remain separate from personal Sheet. Credit grant/spend remains server-authoritative. |
| F8 leave | Settings → confirm disconnect or log out; return later and sign in/reconnect. | Account/workbook switch invalidates old pending work; device revoke denies restore. Deletion and Google permission revocation have separate instructions. | Sheet/Drive originals remain. Clear only the selected workbook/user cache, preview, session, and drafts. |

Local-fixture statement contract: read the first XLSX worksheet only, discard the selected file after parsing, expire the local preview after 15 minutes, and bind it to test identity and Space. Connected statement review has its own ownership, preview, and duplicate checks; a local fixture pass does not prove connected import.

### Core money outcomes

[Figure: What moves, and what stays put](diagrams/rendered/atlas.html#fig-money-outcomes)

| Confirmed action | Cash | Savings | Spending total |
|---|---:|---:|---:|
| Opening balances | Rp100,000 | Rp0 | Rp0 |
| Rp20,000 lunch expense | Rp80,000 | Rp0 | Rp20,000 |
| Rp10,000 income | Rp90,000 | Rp0 | Rp20,000 |
| Rp5,000 transfer to savings | Rp85,000 | Rp5,000 | Rp20,000 |
| Correct lunch to Rp18,000 | Rp87,000 | Rp5,000 | Rp18,000 |

## 5. Receipt approval swimlane

> **Requirement:** **Capture and OCR do not change the balance.** The user checks the draft and explicitly approves one expense.

**Illustrative receipt task:** Rani starts with Rp100,000 in Cash. Her Rp20,000 lunch receipt does not change Cash while it is pending. Once approved and confirmed, exactly **one expense** is recorded and Cash becomes Rp80,000. The swimlanes show the connected capture and approval boundary. For this release, [the existing OCR will prefill the pending review](#receipt-extraction-reuse); the current connected client has not wired that step yet.

[Figure: Taking the photo does not spend any money](diagrams/rendered/atlas.html#fig-receipt-story)

[Figure: Capture and review: photo first, no expense](diagrams/rendered/atlas.html#fig-receipt-capture)

[Figure: Approval: the Sheet confirms the expense](diagrams/rendered/atlas.html#fig-receipt-approve)

The handoffs below also cover [sign-in and workbook setup](diagrams/rendered/atlas.html#fig-setup), [retry](diagrams/rendered/atlas.html#fig-retry), and [disconnection](diagrams/rendered/atlas.html#fig-disconnect). Read each table step across the actors. The table is horizontally scrollable on narrow screens; the numbered rows preserve the same order when read linearly.

| Step | User | Expo app | ZIPPP server | Google | Operational storage |
|---|---|---|---|---|---|
| 1. Sign in | Choose Google and review consent. | Start Web sign-in or Android browser handoff. | Validate callback and establish session. | Authenticates identity and grants approved scopes. | Stores encrypted token/session metadata as configured. |
| 2. Connect Sheet | Select an owned Sheet or confirm creation. | Show choices and require explicit selection. | Check identity, ownership, and create-once claim. | List/create workbook. | Store scoped connection metadata and durable create claim. |
| 3. Load | Open workspace. | Show loading, ready, stale, or unavailable state. | Check session/workbook binding and read ledger. | Return Sheet rows. | Cache last confirmed snapshot by user/workbook with TTL. |
| 4. Capture | Take or choose a receipt photo. | Request permission and strip sensitive EXIF metadata. | Authenticate upload and bind it to the user/receipt. | Store photo in user-owned Drive. | Retain upload ID needed for safe retry. |
| 5. Save pending receipt | Return later to review. | Show pending item in Inbox. | Save receipt reference/status, not a transaction. | Return Drive file reference. | Retain only scoped temporary state needed by the flow. |
| 6. Review | Check merchant, amount, date, account; correct known values. | Keep unknown values blank. | Validate fields, account, and receipt status. | Image remains in Drive; no expense yet. | A draft is not accepted financial data. |
| 7. Approve | Explicitly approve after review. | Send approval with original **operation key**. | Check identity, workbook, revision, key; apply one expense. | Store transaction, receipt relation, and account effect in Sheet. | Must coordinate operation across instances; this is a release gate. |
| 8. Confirm | See Rp80,000 and one lunch entry. | Show confirmed result; reload reads back. | Return confirmed snapshot and invalidate stale cache. | Sheet is canonical read-back. | Completion must be replayable across instances; proof outstanding. |
| 9. Retry after lost reply | Retry rather than enter lunch again. | Reuse upload ID and operation key. | Return completed outcome without second debit. | No duplicate photo or transaction. | Key/result must be durable and workbook-bound; proof outstanding. |
| 10. Disconnect | Disconnect or sign out. | Clear displayed state and identity-bound drafts. | Unlink workbook; invalidate matching cache and preview. | Keep Sheet and photo. | Remove/expire only matching state; release proof outstanding. |

**Honesty note:** M4 development evidence did not prove live receipt approval. The connected Preview approval, retry, and disconnect behavior must be observed before those journeys are advertised.

## 6. Product requirements

> **Requirement:** **F1–F9 define intended behavior.** An implementation or release claim must be verified separately.

Requirement IDs F1–F9 are retained for traceability. They specify intended behavior, not automatic evidence that a release gate passed.

### F1. Connect a Sheet and reopen a workspace

> **Requirement:** **Sign in, then explicitly select or create an owned workbook.** Reopening must use the same workbook, not a sample or duplicate.

[Figure: Connect deliberately, then reopen the same workbook](diagrams/rendered/atlas.html#fig-setup)

[Figure: A failed read must not look like a zero balance](diagrams/rendered/atlas.html#fig-workspace)

| ID | Requirement |
|---|---|
| F1.1 | Private balances appear only in the app. Public `zippp.link` explains the service and links to the app; it never displays a private balance. |
| F1.2 | Web uses an encrypted, httpOnly `zippp_sid` session cookie. The client checks `/api/auth/me` before rendering a connected workspace. |
| F1.3 | Android uses the system browser. The return is bound to the initiating device with a one-time handoff and verifier. |
| F1.4 | OAuth scopes are Sheets, `drive.file`, and `userinfo.email`; no Gmail scope. Offline access and a refresh token are required for the intended connected flow. |
| F1.5 | OAuth `state` is short-lived and httpOnly. Invalid state, incomplete consent, or unverified identity stores no credentials and creates no session. |
| F1.6 | List only compatible workbooks the authenticated user owns. The user explicitly selects one or explicitly creates one. |
| F1.7 | Attaching never replaces or rewrites an existing workbook. Reconnect preserves known tabs and mappings, including `My spending` where supported. |
| F1.8 | Workbook creation uses a durable create-once claim. Concurrent or uncertain retries with the same identity do not create a duplicate. Retry only returns the matching connection. |
| F1.9 | A first-time user creates an account (bank, wallet, cash, or savings) and supplies an opening balance. Returning users see confirmed records. |
| F1.10 | Consent denial, unavailable storage, or failed ledger load is an explicit error. Never substitute a sample balance. |

### F2. Record money and understand the result

> **Requirement:** **An expense counts as spending; income doesn’t.** Validate the entry before saving, then show the confirmed result.

[Figure: One confirmation saves one manual entry](diagrams/rendered/atlas.html#fig-manual-entry)

| ID | Requirement |
|---|---|
| F2.1 | Amount is a **whole-rupiah safe integer** from 1 through 1,000,000,000,000. |
| F2.2 | Description is required and at most 200 trimmed characters. Category is optional. |
| F2.3 | Date is a valid `YYYY-MM-DD` calendar date. |
| F2.4 | Account must exist in the authenticated user’s ledger; otherwise return `ACCOUNT_NOT_FOUND` (404). |
| F2.5 | Expense debits the selected account and counts as spending on the entry date. |
| F2.6 | Income credits the receiving account and does not change spending total. |
| F2.7 | Cancel does not touch the Sheet. |
| F2.8 | After reload, Home and transaction detail match the Sheet. |
| F2.9 | User text is written as RAW values. A description beginning with `=` remains literal text, not a formula. |
| F2.10 | If no account exists, direct the user to Initial setup. |
| F2.11 | Home can hide weekly spending and daily balances independently. |

### F3. Capture a receipt now; review it later

> **Requirement:** **One approval records one expense.** Photos, OCR, deferral, and discard do not create an expense.

See the [receipt storyboard and handoffs](#5-receipt-approval-swimlane).

| ID | Requirement |
|---|---|
| F3.1 | If a camera is unavailable, offer manual entry. |
| F3.2 | Permanent camera denial gives a specific message and Open settings action; gallery selection remains available. |
| F3.3 | Connected mode stores image in user Drive and `drive:<fileId>` in `Receipts`. Image bytes are not stored as a ZIPPP server ledger object. |
| F3.4 | Remove sensitive image metadata before upload. |
| F3.5 | Photo arrival creates a **pending receipt** only; balances do not change. |
| F3.6 | Unknown amount, merchant, and date remain blank. Mock extraction is clearly identified and reviewed. |
| F3.7 | User explicitly chooses Approve as expense, Save for later, or Discard. |
| F3.8 | Approve & next opens another receipt, which still requires its own approval. |
| F3.9 | Lost response reuses the original upload ID and approval key; outcome is one photo and one expense. |
| F3.10 | Approved receipt stores `transactionId`; transaction stores `receiptId`. |
| F3.11 | Reuse the existing Next.js receipt reader to prefill a pending receipt for review. Keep **flags** and **unknown values** visible, provide manual review if the read fails, and never record an expense without **explicit approval**. Prove the connected path in **approved Preview** before release. |

### Receipt extraction reuse

**Required in this production release:** Reuse the deployed receipt reader to prefill the pending review form. The user checks or corrects what was read before approving one personal expense. **Unknown values** stay blank; if the read fails or is unavailable, manual review remains available. A photo or extracted value never changes a balance by itself.

[Figure: Read the receipt, fill the form, then ask for approval](diagrams/rendered/atlas.html#fig-receipt-ocr)

**What review receives:** The [legacy draft adapter](../src/components/app/draft.ts) prefilled editable merchant, date, currency, line items, subtotal, tax, and total. Category was inferred, not read from the receipt. [Hard flags](../src/lib/review-ops.ts) required correction or explicit acknowledgement before legacy acceptance. The connected UI uses only the relevant values for one personal expense, does not infer a payment account, and keeps unknown values empty. See [Next.js extraction and verification](#nextjs-receipt-extraction-and-verification) for how the reader selects and verifies its result.

**What gets saved:** Keep the photo in the authenticated user’s Drive. Bind any draft prefill to that receipt, user and workbook. A late read must not overwrite a correction, follow the user into a different workbook, or revive a discarded receipt. Only explicit approval sends `receipt.approve` through `/api/ledger`; never send this workflow through the old `/api/sheets/append` path. The existing Web credit policy applies to OCR for all registered users, including invited users. Keep billing server-authoritative and Web-only: failed reads and discarded drafts cost zero under the existing policy; charge an eligible accepted scan once, not on capture or retry. Preserve applicable plan handling. Apply these rules through the connected command without using the old append route or introducing pricing or native checkout.

**Implementation status:** The connected Expo flow currently uses manual review and does not call `/api/extract`. The owner reports the reader is deployed and configured; its production configuration was not tested in this documentation pass. Wiring, safe handling, and signed-in Preview evidence are outstanding. The owner’s scope decision updates the earlier manual-only assumption in the planning snapshot; it does not clear SHIP-02, SHIP-03, or SHIP-04 or enable production mobile.

### F4. Select statement rows to import

> **Requirement:** **Preview first, import only selected new rows.** Recheck duplicates before writing.

[Figure: A statement preview is not an import](diagrams/rendered/atlas.html#fig-statement)

| ID | Requirement |
|---|---|
| F4.1 | Accept CSV or XLSX up to 256 KiB and 100 rows. Bank PDFs are unsupported. |
| F4.2 | Each row needs valid date, description, and signed whole-rupiah amount. |
| F4.3 | **Preview** marks invalid rows and duplicates before any write. |
| F4.4 | On confirmation, server **rechecks** account, date, direction, amount, and normalized description (`statementKey`). |
| F4.5 | Expired preview returns `STATEMENT_REVIEW_EXPIRED` (409); changed duplicate set returns `STATEMENT_DUPLICATES_CHANGED` (409); invalid selection returns `STATEMENT_INVALID_SELECTION` (400). |
| F4.6 | Importing the same statement twice never creates the same row twice. |
| F4.7 | Import requires the applicable entitlement (`canImportStatements`). |

### F5. Find, correct, or undo

> **Requirement:** **Reject stale edits and confirm undo.** Never silently delete the original entry.

[Figure: Correct the saved entry, or explicitly undo it](diagrams/rendered/atlas.html#fig-correction)

| ID | Requirement |
|---|---|
| F5.1 | Show stored amount, date, and account before edit. |
| F5.2 | Edit eligible transaction in place. |
| F5.3 | Moving an expense returns funds to the former account and debits the new account; total spending uses the corrected amount. |
| F5.4 | **Undo** reverses the effect only after confirmation. |
| F5.5 | Transfer detail shows both accounts. |
| F5.6 | Every transaction has a `version`; reject stale edits, refresh, and let the user retry. |
| F5.7 | Search with no results offers Clear filters. A missing entry links back to Activity. |

### F6. Transfer, save, and pay bills

> **Requirement:** **Transfers and savings contributions are not spending.** Scheduling a bill changes the forecast; confirming payment creates the expense.

[Figure: A transfer moves funds, not spending](diagrams/rendered/atlas.html#fig-move-money)

[Figure: Scheduling a bill changes the forecast, not Cash](diagrams/rendered/atlas.html#fig-bills)

| ID | Requirement |
|---|---|
| F6.1 | **Transfer** requires distinct source/destination accounts and amount. Insufficient balance returns `INSUFFICIENT_BALANCE` (409). Total funds and spending stay unchanged. |
| F6.2 | Savings goal has a name and target. Contribution moves funds from a non-savings account to savings; it is not spending or income. |
| F6.3 | Bill stores title, amount, due date, recurrence, and reminder. Scheduling changes **forecast only**. |
| F6.4 | **Mark paid** requires account and confirmation, creates exactly one expense, and schedules the next monthly occurrence once via `nextBillId`. |
| F6.5 | Reject bill edit based on stale `version`. |
| F6.6 | Cash-flow cycle start accepts days 1–28 (`MAX_CYCLE_DAY`). |

### F7. Preferences, Spaces, and billing

> **Boundary:** **A Space invite grants no access to personal Sheets or Drive.** Billing stays Web-only and server-authoritative.

[Figure: An invitation opens a Space, not a personal workbook](diagrams/rendered/atlas.html#fig-space-access)

| ID | Requirement |
|---|---|
| F7.1 | EN/ID preference persists in `Settings`. |
| F7.2 | Coaching is optional. Responses are `helpful` or `skip`; disabled coaching returns `COACHING_DISABLED`. No financial score. |
| F7.3 | Well-being check-in is only `steady` or `concern`, stored in `Journal`; it does not alter financial records. |
| F7.4 | Android reminders are opt-in; Android 13+ requests notification permission. Schedule local reminders at 09:00 the day before or on due date, synchronize with bill changes, cancel when disabled. Web explains reminders are unavailable. No server push and no reading notification contents. A scheduled reminder does not prove delivery. |
| F7.5 | Space owner creates Space and invites a mate. Invitee signs in and accepts. Roles are `owner` and `member`. |
| F7.6 | Server checks membership and role for every Space action, including remove, leave, and asset/goal change. |
| F7.7 | Space invite does not grant personal transaction, Sheet, or Drive access. Space assets/goals are separate server records, not a shared Sheet. |
| F7.8 | Credit top-up uses existing Web-only server order flow. Cancelled/unconfirmed payment grants no credits. **No native checkout**. |

### F8. Leave safely

> **Data rule:** **Disconnect and logout preserve the user’s Google files.** The next user must not see the previous user’s totals or drafts.

[Figure: Leave the session or link, keep the Google files](diagrams/rendered/atlas.html#fig-disconnect)

| ID | Requirement |
|---|---|
| F8.1 | Disconnect unlinks the selected Sheet but preserves its rows and Drive photos. |
| F8.2 | Logout ends the session; **files remain**. |
| F8.3 | Returning user signs in or reconnects as needed. |
| F8.4 | Provide separate account-deletion and support instructions. Google permission revocation points to `myaccount.google.com/permissions`. |
| F8.5 | A new user on the same device never sees prior totals, statement previews, or pending writes. |
| F8.6 | Device revoke at `/api/auth/device/revoke` rejects that credential; restore must not display a workspace for it. |

### F9. Admin and operator

> **Boundary:** **Operators can manage invites and credits, not personal Google files.** Server routes return 404 for anyone who is not an admin.

[Figure: Operators manage invitations and credits, not personal data](diagrams/rendered/atlas.html#fig-admin)

| ID | Requirement |
|---|---|
|---|---|
| F9.1 | `/api/admin/*` and `/admin` return 404 for non-admins, including signed-out users. |
| F9.2 | Manual credit grants are **idempotent** per key. A reason creates one in-app notice and sends email; email failure does not block the grant. |
| F9.3 | Admin adds invited email; server creates unique one-time `/?invite=<code>` claimable only by matching Google account. |
| F9.4 | Operator has no read access to user Sheets or Drives. |

## 7. User stories and acceptance criteria

> **Guide:** **Use US IDs for tests and P0–P2 for priority.** Read priority together with the channel’s release gate.

Priorities: **P0** is required for the Web beta when its release gate passes; **P1** may ship only after its channel evidence; **P2** is later. The original six gate stories are S1–S6: S1 setup, S2 manual expense, S3 receipt, S4 statement, S5 correction, S6 disconnect. Stories keep their US identifiers for traceability.

### Epic E1. Access and account

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-01 | P0 | Google sign-in: approval returns the user to the app; denial stays at sign-in with a clear message and no sample data; incomplete consent (including missing refresh token) stores no credentials/session. Refs F1.2, F1.4–F1.5, F1.10. |
| US-02 | P0 | Reopen session: `/rn` checks `/api/auth/me` and opens Home for a valid session; missing/invalid cookie routes to sign-in. |
| US-03 | P1 | Android sign-in: system Chrome consent returns a one-time handoff usable only by initiating device; replay or another device is rejected. |
| US-04 | P0 | Logout ends session and clears cache/previews while preserving Sheet and photo. |
| US-05 | P1 | Revoked device cannot restore a session or display workspace. |

### Epic E2. Workbook setup

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-06 | P0 / S1 | Explicitly create workbook with `Accounts`, `Transactions`, `Bills`, `Receipts`, `Settings`, `Journal`, `_zippp_ops`; reload opens same file, with no duplicate workbook or sample rows; uncertain create retry finds original. |
| US-07 | P0 | List only compatible Sheets owned by user. Attaching never modifies existing rows and preserves known tabs/mappings including `My spending`. |
| US-08 | P0 | First account includes name, kind (bank/wallet/cash/savings), opening balance; then appears in Home. |
| US-09 | P1 | Open connected Sheet link in Google Sheets. |

### Epic E3. Home and monitoring

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-10 | P0 | Home shows today’s spending, daily balances, recent activity; figures match Sheet after reload. Failed initial load shows unavailable + Retry, not zero. |
| US-11 | P1 | Weekly amount and daily balance can be hidden independently; each control has a screen-reader accessible name. |
| US-12 | P1 | Spending details show category/period detail and link to stored transactions. |
| US-13 | P0 | Later load failure preserves last confirmed values with stale label and last-checked time. |

### Epic E4. Manual entry

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-14 | P0 / S2 | Cash Rp100,000 + confirmed Rp20,000 expense => Cash Rp80,000 and one Activity row; cancel has no effect; Rp0 keeps form open with validation. |
| US-15 | P0 | Cash Rp80,000 + Rp10,000 income => Rp90,000; spending total unchanged. |
| US-16 | P0 | Description `=SUM` is stored/displayed literally using RAW values, not evaluated as a formula. |
| US-17 | P1 | Category may be omitted; entry appears as “Uncategorized.” |

### Epic E5. Receipts

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-18 | P0 / S3 | Capture photo to user Drive and create pending Inbox item; balance unchanged. |
| US-19 | P1 | Choose existing gallery photo; gallery works even when camera permission is denied. |
| US-20 | P0 / S3 | Review/correct merchant, amount, date, and account. Unknowns blank. Replaying same approval produces one photo and one expense. |
| US-21 | P0 | Save for later keeps draft fields and pending state; no expense. |
| US-22 | P0 | Discard removes receipt from review without creating expense. |
| US-23 | P1 | Approve & next opens next item; each receipt still requires separate approval. |
| US-24 | P0 | Permanent camera denial gives specific message and Open settings; unavailable camera offers manual entry. |
| US-25 | P2 | Transaction with `receiptId` links to its Drive photo. |

### Epic E6. Statements

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-26 | P0 / S4 | Preview shows existing and new rows; selecting/importing new row creates one transaction; re-preview cannot re-import either row. |
| US-27 | P0 | Rows missing date, description, or integer amount are identified and cannot be selected. |
| US-28 | P0 | Expired preview returns `STATEMENT_REVIEW_EXPIRED`; user must re-preview and review. |
| US-29 | P0 | Over 256 KiB, over 100 rows, and PDF are rejected with clear limits. |

### Epic E7. Activity and correction

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-30 | P0 | Search/filter Activity; no results offers Clear filters. |
| US-31 | P0 / S5 | Move expense from e-wallet to Cash: refund former account and debit Cash; total spending unchanged. |
| US-32 | P0 | Correct Rp20,000 to Rp18,000: for the stated example, Cash becomes Rp87,000 after the other specified transfer, and spending becomes Rp18,000. |
| US-33 | P0 | Undo has explicit confirmation; only confirmed undo reverses transaction effect. |
| US-34 | P0 | Stale transaction version is rejected; refresh and offer retry rather than overwriting newer edit. |

### Epic E8. Accounts and transfers

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-35 | P1 | Add account; it appears in Accounts and account picker. |
| US-36 | P1 | **Transfer** requires distinct accounts and sufficient funds; total funds and spending remain unchanged. |

### Epic E9. Cash flow and bills

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-37 | P1 | Payday cycle accepts day 1–28; e.g. day 25. Other values rejected. |
| US-38 | P1 | Add recurring bill; it appears as forecast with no transaction. |
| US-39 | P1 | Edit unpaid bill changes forecast only; stale version rejected. |
| US-40 | P1 | Mark bill paid with chosen account creates one expense; monthly next occurrence created once. |
| US-41 | P1 | Android reminder is permission-gated, local at 09:00, updated with bill changes, cancelled when off. |
| US-42 | P1 | Web clearly says reminders are unavailable. |

### Epic E10. Savings

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-43 | P1 | Create a named savings target. |
| US-44 | P1 | Contribution moves Rp5,000 from Cash to savings; spending and income totals do not change. |

### Epic E11. Preferences and guidance

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-45 | P0 | Switch EN/ID without reloading financial data. All visible product copy comes from `wording.txt`. |
| US-46 | P1 | Coaching can be off; responses are only Helpful or Skip; no score. |
| US-47 | P1 | Well-being check-in stores Stable/Concern in `Journal` without changing finances. |

### Epic E12. Spaces

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-48 | P1 | Create a Space for shared assets/goals. |
| US-49 | P1 | Owner invites a mate using expiring invitation; no private transaction access. |
| US-50 | P1 | Invitee signs in, accepts valid invite; expired invite rejected. |
| US-51 | P1 | Owner can remove member; member can leave; server checks role on each action. |
| US-52 | P1 | Members can update permitted shared assets/goals; non-member is rejected. |

### Epic E13. Web billing

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-53 | P1 | Web user sees credit balance and nearest expiry. |
| US-54 | P1 | Web top-up uses preset amount and server order. Below-minimum and cancelled/unconfirmed orders grant no credit; grant is idempotent. |
| US-55 | P2 | Exclusive invite user may receive invite-specific minimum. |

### Epic E14. Leave

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-56 | P0 / S6 | Disconnect/logout/test-user switch preserves original Google files; next user cannot see prior records, **preview**, or pending write. |
| US-57 | P0 | User can find account deletion, support, and Google permission-revocation instructions. |

### Epic E15. Reliability

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-58 | P0 | Retry after lost response uses same **operation key**, user, and workbook; one financial effect. |
| US-59 | P0 | Two server instances writing same workbook: each confirmed change persists once; reject writes if safe coordination is unavailable. |
| US-60 | P0 | Account switch never sends prior pending write to a different workbook. |
| US-61 | P1 | Supported direct Sheet edits are read correctly; unreadable rows return `LEDGER_UNREADABLE:<tab>:<row>` and are never guessed. |

### Epic E16. Accessibility

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-62 | P0 | Main journey works without mouse using Tab, Enter, Escape; visible focus uses `#34728F`. |
| US-63 | P0 | Every control has accessible name; balance changes are announced. |
| US-64 | P1 | Lottie motion stops when reduced motion is enabled. |
| US-65 | P0 | Transaction type has text label and is not conveyed by color alone. |

### Epic E17. Operator

| ID | Priority | Story and acceptance |
|---|---:|---|
| US-66 | P0 | Non-admin receives 404 on all admin routes. |
| US-67 | P1 | Operator can add tester email and create invite link. |
| US-68 | P1 | Manual credit grant is idempotent; in-app notice appears once; failed email does not block grant. |
| US-69 | P0 | Operator has ledger-write kill switch and can restore previous build; drill is recorded before inviting users. |

### Traceability

| Requirements | Story IDs |
|---|---|
| F1 | US-01–US-09 |
| F2 | US-10, US-11, US-13–US-17 |
| F3 | US-18–US-25 |
| F4 | US-26–US-29 |
| F5 | US-12, US-30–US-34 |
| F6 | US-35–US-41, US-43–US-44 |
| F7 | US-42, US-45–US-55 |
| F8 | US-04, US-05, US-56–US-57 |
| F9 | US-66–US-69 |
| Cross-cutting | US-58–US-65 |

## 8. Screens and routes

> **Boundary:** **Prototype screens and connected Expo routes are different inventories.** The prototype is the design reference; the route table describes the app.

Names come from `spec/wording.txt` (`demo.<id>`). Implementation paths are expected to be checked against the live repository; the inventory below records the source PRD contract, not a promise of visual parity with the prototype.

[Figure: Public routes and connected screen groups](diagrams/rendered/atlas.html#fig-sitemap)

| ID | Screen | Main purpose | Main command / API |
|---|---|---|---|
| `welcome` | Welcome | Product introduction | None |
| `setup` | Initial setup | Select/create workbook and first account | `account.create`, `onboarding.complete` |
| `home` | Home | Today’s spending, daily accounts, recent Activity, Inbox | Read |
| `expense` | Add expense | Manual expense | `transaction.create` |
| `receipt` | Capture receipt | Camera/gallery | `receipt.photo` |
| `inbox` | Receipt Inbox | Pending receipts | Read |
| `receiptReview` | Review receipt | Correct and decide | `receipt.update`, `receipt.approve`, `receipt.discard` |
| `income` | Record income | Manual income | `transaction.create` |
| `activity` | Activity | Search/filter and import | `statement.import` |
| `transaction` | Transaction details | Edit/undo | `transaction.edit`, `transaction.undo` |
| `spending` | Spending details | Spending by period/category | Read |
| `accounts` | Accounts and balances | Account, add, transfer | `account.create`, `account.transfer` |
| `cashflow` (`plans`) | Cash flow | Income, upcoming bills, cycle | `cashflow.cycle` |
| `payment` (`bill`) | Bill details | Create/edit/mark paid | `bill.create`, `bill.edit`, `bill.pay` |
| `goal` | Savings goal | Goal and contribution | `goal.update`, `goal.contribute` |
| `coaching` | Coaching | Optional guidance | `coaching.respond` |
| `settings` | Settings | Language, reminder, Space, billing, disconnect, logout | `settings.update` and APIs |
| `wellbeing` | Well-being check-in | Non-scored check-in | `wellbeing.checkin` |
| `spaces` | Space | Create/select/invite/remove | Space APIs |
| `join` | Join | Accept Space invite | Space APIs |
| `topup` | Top-up (Web only) | Existing Web billing | Top-up APIs |
| `statement` | Statement import | Preview and confirm | `statement.import` |

Implementation-file map from the existing one-UI Expo app:

| Screen ID | File |
|---|---|
| `welcome` | `apps/expo-compat/src/demo/screens/WelcomeScreen.tsx` |
| `setup` | `apps/expo-compat/src/demo/screens/SetupScreen.tsx` |
| `home` | `apps/expo-compat/src/demo/screens/HomeScreen.tsx` |
| `expense` | `apps/expo-compat/src/demo/screens/ExpenseScreen.tsx` |
| `receipt` | `apps/expo-compat/src/demo/screens/ReceiptScreen.tsx` |
| `inbox` | `apps/expo-compat/src/demo/screens/InboxScreen.tsx` |
| `receiptReview` | `apps/expo-compat/src/demo/screens/ReceiptReviewScreen.tsx` |
| `income` | `apps/expo-compat/src/demo/screens/IncomeScreen.tsx` |
| `activity` | `apps/expo-compat/src/demo/screens/ActivityScreen.tsx` |
| `transaction` | `apps/expo-compat/src/demo/screens/TransactionScreen.tsx` |
| `spending` | `apps/expo-compat/src/demo/screens/SpendingScreen.tsx` |
| `accounts` | `apps/expo-compat/src/demo/screens/AccountsScreen.tsx` |
| `cashflow` | `apps/expo-compat/src/demo/screens/PlansScreen.tsx` |
| `payment` | `apps/expo-compat/src/demo/screens/BillScreen.tsx` |
| `goal` | `apps/expo-compat/src/demo/screens/GoalScreen.tsx` |
| `coaching` | `apps/expo-compat/src/demo/screens/CoachingScreen.tsx` |
| `settings` | `apps/expo-compat/src/demo/screens/SettingsScreen.tsx` |
| `wellbeing` | `apps/expo-compat/src/demo/screens/WellbeingScreen.tsx` |
| `spaces` | `apps/expo-compat/src/demo/screens/SpacesScreen.tsx` |
| `join` | `apps/expo-compat/src/demo/screens/JoinScreen.tsx`, `apps/expo-compat/app/join.tsx` |
| `topup` | `apps/expo-compat/app/topup.tsx` |
| `statement` | `apps/expo-compat/src/StatementImport.tsx` |

Bottom navigation is hidden on Welcome and setup; Receipt Review has its focused review flow. Receipt-related screens map to Capture; Cash Flow screens map to that tab; remaining core screens map to Home. Every data screen has loading, empty, first-load error, stale, offline, pending, rejected, and permission-denied states as applicable. Loading must not look like a zero balance.

| Route | Owner and purpose |
|---|---|
| `/`, `/id` | Next.js marketing EN/ID |
| `/rn` | Same-origin connected Expo Web export |
| `/demo` | Expo UI in in-memory preview, persistent local fixture, or connected mode |
| `/join`, `/space` | Space invitation and membership |
| `/topup` | Web-only top-up |
| `/privacy` and legal routes | Bilingual legal/privacy disclosure |
| `/admin` | Operator; non-admin gets 404 |

### Prototype relationship and limits

The [interactive v1.1 prototype](../apps/expo-compat/design/ZIPPP-Prototype-v1.1.html) is the **primary design reference** for Phase 08. Apply its layout and visual hierarchy in Expo, including the illustrated Today summary, Money cards, Cash flow calculation, and Activity rows. Compare captured Expo screens to the Pen reference on phone-sized Web before rebuilding Android for the redesign. A passing financial smoke test does not establish visual parity. The [v1 interactive prototype](../apps/expo-compat/design/prototype.html), journey screenshots and [30-screen walkthrough](diagrams/prototype-review/index.html) are retained as v1 evidence. They are not a map of the in-progress v1.1 app. The older v0.8 reference is supplementary; Coaching and Well-being are not shown in the design prototypes.

### V1.1 implementation requirements

- **V11-MONEY:** Today stays the landing screen, with Activity and Money as primary destinations. Receipt capture and manual entry stay reachable. Money separates spendable wallet balances, the current forecast, recorded spending and savings. No sample values appear in a connected workspace.
- **V11-FORECAST:** Today, Money and Cash flow use one snapshot calculation. The estimate subtracts unpaid bills due before the next cycle starts from spendable wallet balances. Include overdue bills and identify them. Exclude savings, paid bills and bills due on or after the next cycle start. Invalid or unrepresentable inputs leave the estimate unavailable. Use the existing local calendar and cycle days 1–28. The bill list shows the same inputs as the estimate. Paying a bill does not deduct it twice.
- **V11-PERIOD:** A cycle/month picker controls recorded spending and its Activity drilldown only. Show date bounds. Wallets, savings, current forecast and current bills stay unchanged. An empty period is not an unavailable estimate.
- **V11-WALLET:** Open Activity scoped to a stable wallet ID. A transfer appears from both affected wallets, once in unfiltered Activity, without counting as spending. Wallet rename is a separate action and does not change its ID or balance.
- **V11-DATE:** An eligible manually recorded expense can be moved to another date without altering account balances. The spending total and Activity use the saved date after reload. Time editing is outside this iteration.
- **V11-CASH:** Count Cash, review the difference, and confirm one balance adjustment. The accepted adjustment changes the balance and current forecast without appearing as income or spending. Cancel, no difference, or stale confirmation do not change balances. Connected writes remain gated on workbook compatibility and retry safety. A new tracking reminder is outside this iteration.

See the [Phase 08 context](../.planning/phases/08-prototype-v1-1/08-CONTEXT.md) and [first implementation plan](../.planning/phases/08-prototype-v1-1/08-01-PLAN.md) for scope and verification.

The **Expo app** has 18 primary screens plus supporting routes. The prototype uses sample data and simulated handlers; it does not sign in, run OCR, upload to Drive, or write to Google. The prototype’s screen picker is only a design aid, and full visual parity is not a first-release gate.

| Task | Prototype screen IDs | Expo distinction |
|---|---|---|
| Setup | `welcome`, `choose`, `setup`, `ready` | Expo setup uses real sign-in and Sheet connection in connected mode. |
| Home and entry | `home`, `what`, `amount`, `income` | Expo expense entry is amount-first. |
| Receipts | `capture`, `receipts`, `review` | Expo capture/inbox/review does not mean prototype upload is connected. |
| History | `activity`, `range`, `transaction`, `edittx`, `spending` | Expo includes statement import and real connected command paths. |
| Accounts | `money`, `accounts`, `editwallet`, `addaccount` | The prototype’s Wallet balances screen has an unwired Add account button; the form is in the HTML but has no working entrance. Expo has an add-account control in Accounts. |
| Bills and savings | `cashflow`, `bill`, `editbill`, `payday`, `savings`, `addsave`, `editgoal` | The prototype toggles sample bill status, allows taking money out of savings, and has a last-day payday option. Those are not connected requirements; Expo uses a confirmed payment, savings contribution, and cycle days 1–28. |
| Settings | `settings`, `space`, `privacy` | Not every Expo feature (Space join, coaching, well-being, reminders, Web top-up) is represented. |

<!-- prd:prototype-map -->

Visual comparisons use matching language and seed data at 360×715 and 390×844. Compare geometry, spacing, type, line weight, color, controls, and text wrapping. A screenshot match is not proof of interaction, connected behavior, or release readiness.

## 9. System design, data, and API contracts

> **Data rule:** **Sheets is the personal ledger. Drive owns receipt files.** ZIPPP coordinates access and writes; Space records, billing, and operational storage remain separate.

### System boundary

[Figure: Customers own their files; ZIPPP coordinates access](diagrams/rendered/atlas.html#fig-system-context)

[Figure: Application clients, API, and storage boundaries](diagrams/rendered/atlas.html#fig-services)

**Ownership boundary:** **Operational storage** coordinates service work. It is not a second authoritative personal financial ledger. A user’s Sheet is **canonical** for accepted personal transactions; Drive owns receipt files. Space assets/goals are a separate shared feature. The product principle “no second ledger” and separate Space records can be interpreted differently; preserve this distinction and see [open decisions](#14-open-decisions).

### Main request path

[Figure: From confirmed intent to a canonical read-back](diagrams/rendered/atlas.html#fig-command)

[Figure: An uncertain reply is not a confirmed write](diagrams/rendered/atlas.html#fig-retry)

1. `/api/ledger` obtains session/user and connected workbook context (`route-context.ts`).
2. Connection store returns only the authenticated user’s chosen workbook.
3. Connected writer checks idempotency, `version`, and readable Sheet structure.
4. `applyLedgerCommand` validates/applies the command; it is shared with local finance reducer.
5. Google adapter parses/serializes exact Sheet columns and writes **RAW values**.
6. Server returns confirmed snapshot and entity IDs; scoped cache is refreshed.

Current release risk: the in-process writer lock is not a distributed lock, and a Drive revision check is not atomic compare-and-swap. SHIP-02 requires distributed coordination or enforced single-writer topology; if a supported writer can overwrite confirmed changes, stop and record no-go.

### Technology and service boundaries

- **App:** Expo SDK, React Native, Tamagui, one shared UI/store in `apps/expo-compat`; preserve the required native host at `apps/expo-compat/android/`.
- **Web/backend:** Next.js App Router and TypeScript. Expo Web is exported to same-origin `/rn`; reuse the existing backend and API contracts.
- **Google:** Google OAuth, Sheets API for personal ledger, and Drive API (`drive.file`) for receipt files.
- **Existing receipt reader:** [Next.js extraction and verification](#nextjs-receipt-extraction-and-verification) for image-to-editable values, required in this release. It is not wired into the current connected client, and it will never write accepted personal transactions.
- **Operational services:** Vercel hosts the existing web app; Upstash Redis stores scoped operational state. Google tokens are encrypted. Provider credentials never enter the client bundle.
- **Measurement/testing:** PostHog/Vercel Analytics without financial payload; Playwright for browser checks and Maestro for Android flow evidence.
- **Version authority:** Exact dependency versions are volatile; `package.json` and lockfiles are authoritative. Check current official provider limits/policies during release work. Do not use this PRD to infer a provider upgrade or migration.

No new backend framework, broad provider migration, native billing, or production mobile enablement is approved by this PRD.

### Personal workbook data model

[Figure: The personal workbook: how records link](diagrams/rendered/atlas.html#fig-workbook)

[Figure: Space records sit outside the personal workbook](diagrams/rendered/atlas.html#fig-space-model)

Headers are exact; parser rejects unknown/mismatched structure instead of guessing.

| Sheet tab | Columns / contract | Purpose |
|---|---|---|
| `Accounts` | `ID, Name, Kind, Balance` | `Kind`: `bank`, `wallet`, `cash`, `savings`. |
| `Transactions` | `ID, Date, Kind, Title, Category, Amount, Account ID, To account ID, Bill ID, Next bill ID, Receipt ID, Statement key, Version` | Kind: `expense`, `income`, `transfer`; date `YYYY-MM-DD`. |
| `Bills` | `ID, Title, Amount, Due, Recurring, Reminder, Paid, Recurring day, Version` | Forecast and payment state. |
| `Receipts` | `ID, Status, Title, Amount, Date, Account ID, Source, Photo, Transaction ID` | Status pending/approved; source manual/photo/mock; photo `drive:<fileId>`. |
| `Settings` | `Key, Value` | Language, notifications, coaching, cycle day, savings configuration. |
| `Journal` | `Kind, Value` | Coaching responses and check-ins. |
| `_zippp_ops` | `Key, Fingerprint, Entity, At` | Recent idempotency results; `MAX_OPS` bounds retained operations. |

### Operational data and environment

| Data | Location and rule |
|---|---|
| Google access/refresh tokens | Upstash Redis; AES-256-GCM using `TOKEN_ENCRYPTION_KEY`. Never send to client/log. |
| Session and workbook connection | Minimal metadata in operational storage, scoped to user. |
| Create-once claim | Durable operational storage to prevent duplicate workbook creation. |
| Financial snapshot cache | Disposable; scoped by user and workbook; TTL, freshness time, invalidated on connection change/disconnect. |
| Statement preview | Short-lived; scoped to user/workbook/account; removed after import or disconnect; no persistent accepted rows until confirmation. |
| Billing credits/orders | Existing separate server ledger. |
| Space | Server records separate from personal Sheet. |
| Android bearer token | Device secure storage. |
| Android receipt draft | Device SQLite; clear on account/identity switch as required. |

Storage must fail closed in deployed connected mode. Do not silently fall back to `/tmp`, in-memory-only coordination, or non-durable local storage. Current historical adapter order mentions Upstash Redis REST, old Vercel Blob, then local filesystem; the release contract requires verified durable storage and forbids a connected production fallback to local disk.

**Environment ladder:** local synthetic fixture -> connected development/test account -> isolated HTTPS Preview -> production. Each step is a distinct evidence level. Production has not been authorized; production mobile remains off.

### Next.js receipt extraction and verification

[Figure: How Next.js reads and checks a receipt](diagrams/rendered/atlas.html#fig-nextjs-receipt-scan)

**Existing API contract.** [`POST /api/extract`](../src/app/api/extract/route.ts) accepts multipart `image`: JPEG, PNG, or WebP, with a 12 MiB cap in the handler. A successful legacy response includes structured receipt values, verification flags when present, a server-issued `scanId`, timings, and debug data. A non-receipt or unreadable image can return a refusal (`422`); provider-stage failures can return an extraction error (`502`). The route reads an image; it does not upload to Drive, read the user’s Sheet, or approve an expense. The handler’s cap does not establish what the release host or providers will accept.

**Existing provider sequence.** The [pipeline](../src/lib/extract-pipeline.ts) has configurable ordering. In its normal PaddleOCR-first path:

1. **Read and structure.** **PaddleOCR** reads text from the photo. The server builds numbered OCR rows; DeepSeek receives those rows and returns receipt JSON. In this text-only step DeepSeek does not receive the image.
2. **Check the read.** The [verifier](../src/lib/verify-receipt.ts) checks amounts, merchant, and date against available OCR evidence, and checks line and total arithmetic. If available evidence contradicts a value, the verifier can clear it and flag the field. If there was no OCR evidence, values can be returned marked `ungrounded`, not as confirmed facts. Inferred category is distinct from values actually read.
3. **Reread or fall back.** If the OCR leg is slow and the parallel attempt is configured, DeepSeek Vision can start reading the photo while OCR continues. On a weak read, one verification-triggered reread can use the image and numbered OCR text. Keep the reread only if it is clean or improves on the previous result. If the primary attempt fails, the usual fallback order is direct **DeepSeek Vision**, then **Gemini**. Use any OCR evidence already available when checking a fallback result.
4. **Return a draft, not a write.** Review uses the editable values, unknowns, and flags. Failure or refusal leaves manual review available; an image, a read, a retry, or a discard never creates an expense.

**Connected-release boundary.** Reuse the existing extractor behind the **authenticated Next.js path**, with receipt/user/workbook binding, the same server-side OCR entitlement and credit rules for all registered users, and safe retry behavior. Do not adopt the legacy request/response unchanged as the connected contract. User Drive retains the receipt file; providers receive only what the read requires, not Google credentials, workbook records, or identity metadata. Document provider use and verify approved handling and retention. Do not expose the legacy raw debug data (OCR text, rows and model payloads) in connected client responses, logs, or analytics; retain only safe operational metadata and the scoped review result. Keep picture upload and financial approval idempotent using their existing contracts. No new paid provider, pricing, or native billing is implied.

### API catalog

> **Boundary:** **`/api/extract` reads a receipt; `/api/ledger` handles approved writes.** An extracted value is not a confirmed transaction.

| Method and route | Responsibility |
|---|---|
| `GET /api/auth/login`, `GET /api/auth/callback` | Web OAuth start/callback and session. |
| `GET /api/auth/me`, `POST /api/auth/logout` | Session profile/logout. |
| `GET/POST /api/auth/native/[step]` | Android browser OAuth and device-bound handoff. |
| `GET /api/auth/devices`, `POST /api/auth/device/revoke` | Device listing/revocation. |
| `GET/POST /api/ledger/setup` | Owned workbook list, explicit attach/create. |
| `GET/POST /api/ledger` | Read snapshot and execute command. |
| `POST /api/ledger/statement` | Parse and return a scoped statement preview; no write. Confirmed `statement.import` is sent through `POST /api/ledger` and rechecks selected rows. |
| `POST /api/receipts/file?receiptId=…` | Authenticated upload to user Drive; upload is not approval. |
| `POST /api/extract` | Existing Next.js image reader; reuse for connected prefill with the documented scoping and safe response controls. Returns review data, never a ledger write. |
| `GET /api/sheets/workspace` | Current connected-workspace metadata, scoped to authenticated user. |
| `POST /api/sheets/disconnect` | Unlink selected workbook; keep Google assets. |
| `/api/spaces/*`, `POST /api/spaces/join` | Space and membership; check role every request. |
| `GET /api/billing/balance`, `/api/billing/plan` | Credit/plan status. |
| `/api/topup/config`, `/api/topup/orders/*` | Existing Web-only order flow. |
| `/api/paddle/webhook`, `/api/kasera/webhook`, `/api/doku/notify` | Provider-signed payment notifications. |
| `/api/admin/*` | Admin-only; 404 otherwise. |
| `GET /api/app-version` | Android update/version manifest. |

### Ledger command catalog

| Command | Financial effect / expected failure |
|---|---|
| `account.create` | Add account; invalid input => `INVALID_REQUEST`. |
| `account.transfer` | Move between accounts; insufficient funds => `INSUFFICIENT_BALANCE`. |
| `transaction.create` | Expense or income; invalid/missing account is rejected. |
| `transaction.edit` | Correct eligible transaction; stale version rejected. |
| `transaction.undo` | Reverse transaction after confirmation. |
| `receipt.photo` | Pending receipt reference/photo only; no balance effect. |
| `receipt.mock` | Synthetic local fixture only. |
| `receipt.update` | Save pending draft. |
| `receipt.approve` | Create one expense and link receipt. |
| `receipt.discard` | Remove from review; no transaction. |
| `statement.import` | Import selected new rows; expired/changed preview or invalid selection returns named errors. |
| `bill.create`, `bill.edit` | Forecast only; stale edit rejected. |
| `bill.pay` | One expense; balance validation. |
| `cashflow.cycle` | Store cycle start; invalid => `INVALID_CYCLE_DAY`. |
| `goal.update`, `goal.contribute` | Create/update goal or transfer savings; invalid account/insufficient funds rejected. |
| `settings.update` | Language, notification, coaching settings; invalid => `INVALID_SETTING`. |
| `coaching.respond` | `helpful`/`skip`; disabled/invalid => `COACHING_DISABLED` / `INVALID_COACHING_CHOICE`. |
| `wellbeing.checkin` | `steady`/`concern`; invalid => `INVALID_CHECKIN`. |
| `onboarding.complete` | Mark setup complete. |
| `fixtures.reset` | Local fixture only. |

## 10. Design system

> **Guide:** **Brand v3 supplies the tokens; app screens supply the evidence.** The PRD palette is a reading aid, not an app token source.

The app source of truth is **Brand v3** JSON and shared Expo UI tokens, not this document’s HTML styling. Light theme is the verified starting point. Dark semantic values exist; a complete dark experience is not claimed until all screens/platforms pass.

### Semantic light colors

| Semantic token | Hex | Use |
|---|---|---|
| `background` | `#FFFBF7` | Main canvas |
| `surface` | `#F6F1E9` | Card/panel |
| `borderDecorative` | `#E8DFD5` | Divider |
| `borderControl` | `#777B70` | Input/control border |
| `textPrimary` | `#1F3529` | Main text |
| `textSecondary` | `#62665B` | Supporting text |
| `brandAccent` | `#CE714A` | Brand accent |
| `actionBackground` / `actionForeground` | `#A64E2E` / `#FFFBF7` | Primary action |
| `actionPressed` | `#783721` | Pressed action |
| `focusRing` | `#34728F` | Visible focus |
| `captureBackground` / `captureForeground` | `#1C3427` / `#FFFBF7` | Camera surface/text |
| `balanceSurface` | `#DCE3D2` | Balance card |
| `expenseSurface` | `#FAE9DF` | Expense card |
| success background/text | `#E1EEE4` / `#2F5E43` | Success |
| warning background/text | `#FEF3D1` / `#92600E` | Warning/stale |
| error background/text | `#FDE4E2` / `#962C2A` | Error |
| info background/text | `#E0EEF5` / `#285B74` | Information |

### Full Brand v3 color ramps

The 12 families and all 11 shades are preserved here. Semantic token use remains authoritative; do not select arbitrary ramp values within app screens.

| Family | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| paper | `#FFFBF7` | `#F6F1E9` | `#E8DFD5` | `#DED5CB` | `#C3B9AD` | `#A89D90` | `#867D72` | `#665F55` | `#4B453E` | `#312D27` | `#25211D` |
| oliveGray | `#F5F6F1` | `#ECEDE6` | `#D9DCD0` | `#C4C7BB` | `#AFB2A6` | `#9B9D91` | `#777B70` | `#62665B` | `#464C42` | `#2C332A` | `#20271F` |
| forest | `#F1F8F2` | `#E1EEE4` | `#C0DBC9` | `#9FC8AE` | `#75A889` | `#4A8865` | `#3C7354` | `#2F5E43` | `#284832` | `#1F3529` | `#1C3427` |
| sage | `#F5F7F0` | `#E9EDE2` | `#DCE3D2` | `#C3CCB6` | `#AAB69A` | `#8D9E7B` | `#71865C` | `#506545` | `#30452F` | `#203120` | `#192819` |
| terracotta | `#FFF5EF` | `#F7E5D9` | `#F5CEBA` | `#F2B79B` | `#E19473` | `#CE714A` | `#BD623F` | `#A64E2E` | `#783721` | `#4D2115` | `#39170F` |
| peach | `#FFF9F5` | `#FAE9DF` | `#F1D4C2` | `#ECBEAA` | `#E6A992` | `#DF937A` | `#C5725B` | `#AA513C` | `#7C3B2D` | `#50271E` | `#3C1D17` |
| cream | `#FCFBF5` | `#F5F4EA` | `#EBE6D4` | `#E1D9BE` | `#CABF9E` | `#B4A67F` | `#958863` | `#786B49` | `#584E34` | `#393221` | `#2B2518` |
| amber | `#FFFAE9` | `#FEF3D1` | `#FBE4A0` | `#EFCE7D` | `#E3B857` | `#D7A225` | `#B48019` | `#92600E` | `#69440B` | `#432907` | `#311D05` |
| crimson | `#FFF2F1` | `#FDE4E2` | `#F8C9C4` | `#EFA39C` | `#E47D75` | `#D6534E` | `#B93B38` | `#962C2A` | `#6C2120` | `#451616` | `#331011` |
| mineral | `#F0F7FA` | `#E0EEF5` | `#C1DDEB` | `#9AC2D6` | `#72A7C2` | `#498DAD` | `#34728F` | `#285B74` | `#1D4255` | `#132B38` | `#0E202A` |
| teal | `#E9FAF5` | `#D6F5ED` | `#AFEADD` | `#86D0BF` | `#5BB6A1` | `#239C85` | `#1D8371` | `#176A5E` | `#134F47` | `#0E3531` | `#0B2926` |
| plum | `#FBF3FA` | `#F4E6F2` | `#E5CBE2` | `#CFABCA` | `#BA8BB3` | `#A46C9C` | `#8C5984` | `#75466D` | `#593352` | `#3E2138` | `#31182C` |

### Dark semantic values

These values exist in Brand v3, but a complete dark theme has not been verified across screens/platforms and is not claimed.

| Token | Hex |
|---|---|
| `background` | `#1C3427` |
| `surface` | `#1F3529` |
| `textPrimary` | `#FFFBF7` |
| `textSecondary` | `#C3CCB6` |
| `actionBackground` | `#F2B79B` |
| `actionForeground` | `#1C3427` |
| `actionPressed` | `#E19473` |
| `focusRing` | `#9AC2D6` |
| `borderControl` | `#8D9E7B` |
| `borderDecorative` | `#284832` |
| `successBackground` / `successText` | `#284832` / `#E9EDE2` |
| `warningBackground` / `warningText` | `#432907` / `#FBE4A0` |
| `errorBackground` / `errorText` | `#451616` / `#F8C9C4` |
| `infoBackground` / `infoText` | `#132B38` / `#C1DDEB` |

### Chart colors and contrast evidence

| Chart role | Hex |
|---|---|
| Forest | `#3C7354` |
| Terracotta | `#CE714A` |
| Mineral | `#34728F` |
| Amber | `#B48019` |
| Plum | `#8C5984` |
| Teal | `#1D8371` |

The Brand v3 file records these text-pair ratios; all are marked as passing WCAG AA in that file. Preserve the semantic pairing if tokens change.

| Pair | Contrast ratio |
|---|---:|
| Body | 12.75 |
| Secondary text | 5.71 |
| Primary button | 5.44 |
| Capture button | 12.99 |
| Sage surface | 9.98 |
| Peach surface | 11.12 |
| Success | 6.26 |
| Warning | 4.86 |
| Error | 6.46 |
| Information | 6.24 |
| Dark canvas | 12.99 |
| Dark secondary | 8.05 |
| Dark primary button | 7.66 |

Preserve Brand v3 legacy aliases: `ink`, `muted`, `faint`, `line`, `controlLine`, `action`, `paper`, `soft`, `sage`, `sageStrong`, `sageWash`, `sageInk`, `peach`, `peachStrong`, `terracotta`, `terracottaDark`, `terracottaWash`, `cream`, and `capture`. Preserve the layered-card logo and existing aliases during changes.

### Typography, sizing, and components

| Element | Specification |
|---|---|
| Expo app type | System font: San Francisco, Roboto, or browser sans-serif. Marketing site uses Archivo headings (`--font-head`, Arial Narrow fallback) and Inter body with system fallbacks. The HTML prototype uses Nunito for UI and Inter for status time; this is a known reference/implementation difference. |
| Brand wordmark | 29/35 px, weight 800, letter spacing −1.5, beside layered sage/paper/terracotta card mark. |
| Money/display | Large Home value 26–27 px, line height 30–32, weight 700; use tabular numerals for aligned amounts. |
| Headings | Screen title 15/21, weight 600; screen heading 20/26, weight 700; section 15/20–21, weight 600–700. |
| Body and labels | Body 13–14 px with 20–22 px line height; labels 11–12/16–17; button 14/18. These describe current app tokens, not this PRD’s typography. |
| Radius and controls | Control radius 7; card 12; selected large sheet surface 18. Button 43 high (large 48), input 42, select 37, option 50. Primary/native touch actions should target at least 44. |
| Layout | App content centered and capped near 400 px; normally 16 horizontal and 12 vertical padding. Reference frames 360×715 and 390×844. Common gaps are 4, 7, 9, 10, and 12. Wide layout replaces bottom tabs with sidebar. |
| Icons | `lucide-react-native` in app and `lucide-react` on site; accessible label or adjacent text. Do not use emoji as controls. |
| Button | Primary/secondary and large variants; default, pressed, disabled, loading states. |
| Tap | Generic touch target with accessible label and `testID`; selected or unselected. |
| TextField | Default, compact, amount; error state. |
| SelectField / AccountSelect | Accessible selected value/options; account remains distinct from Google identity. Native and Web implementations preserve platform behavior. |
| ChipGroup / Choice / CheckRow | Single selection; choice can include description; check row can be checked/disabled. |
| Brand and illustration | `ZipppBrand`, `ZipppIcon`, `ZipppLottie`; icon stroke about 1.8. Illustrations are decorative and hidden from accessibility navigation. |
| Platform implementation | Shared UI under `apps/expo-compat/src/ui/`; native `.tsx` and Web `.web.tsx` variants. Keep React DOM behavior in Web files. |
| Motion | Lottie art is decorative; stop when reduced motion is active or not yet known. Navigation stays usable without animation or swipe. |
| Accessibility | Text labels accompany color. Keyboard focus uses `#34728F`. Avoid clipped text; screen readers receive accessible names and balance changes. |

Current Lottie asset names are `welcome-ledger`, `setup-sheet`, `ready-folder`, `home-morning-landscape`, `amount-pencil`, `income-envelope`, `capture-focus`, `capture-guide`, `receipts-inbox`, `review-magnifier`, `activity-ribbon`, `transaction-tag`, `spending-basket`, `accounts-wallet`, `cashflow-bridge`, `bill-calendar`, `savings-sprout`, `settings-dials`, and `wellbeing-stones`. These are visual assets, not required information. `apps/expo-compat/src/design/brand-v3.colors.json` remains the source of truth for palette, aliases, chart colors, and contrast pairs.

## 11. Quality requirements

> **Requirement:** **Enforce identity, scope, and entitlements on the server.** Reject unsafe writes and label stale data rather than guessing or falling back silently.

### Security

| ID | Requirement |
|---|---|
| NF-SEC-01 | Server enforces authorization, user/Space isolation, entitlements, and admin checks. |
| NF-SEC-02 | Google access and refresh tokens are encrypted at rest with AES-256-GCM and `TOKEN_ENCRYPTION_KEY`. |
| NF-SEC-03 | No secrets in client bundles, logs, or `NEXT_PUBLIC_*` variables. |
| NF-SEC-04 | Mobile API remains disabled (`MOBILE_API_ENABLED`) until separately authorized. `MOBILE_JWT_SECRET` is at least 32 bytes; production fails closed. |
| NF-SEC-05 | Android release has no loopback origin, local-only handoff path, or debug signing. Do not disable safety checks to pass Preview. |
| NF-SEC-06 | Remote storage errors are logged without financial payload and fail the request; no silent `/tmp` fallback. |
| NF-SEC-07 | Release permissions are limited to actual need: no microphone; overlay only in debug. |

### Privacy

| ID | Requirement |
|---|---|
| NF-PRV-01 | ZIPPP does not store a second authoritative personal-finance ledger. |
| NF-PRV-02 | Telemetry excludes photos, statement contents, amounts, credentials, and account numbers. |
| NF-PRV-03 | Financial cache is user/Space/workbook scoped, has TTL and last-checked time, and is invalidated when connection changes. |
| NF-PRV-04 | EN/ID privacy notice accurately describes Sheet row access, temporary cache, and receipt storage. |
| NF-PRV-05 | Do not scrape Android accessibility-service data. |

### Reliability and integrity

| ID | Requirement |
|---|---|
| NF-REL-01 | Every write command includes **operation key**; `_zippp_ops` records key, fingerprint, entity, and time. |
| NF-REL-02 | Same key + same fingerprint replays prior result; same key + changed fingerprint is rejected. |
| NF-REL-03 | Current code’s process-local lock and Drive revision check are not atomic distributed compare-and-swap. Two-instance safety must be proven before beta writes; otherwise enforce a safe single-writer topology or **fail closed**. |
| NF-REL-04 | Credit grants are **idempotent**; credit spending remains **atomic** (Redis Lua `EVAL`). |
| NF-REL-05 | Unreadable Sheet data returns structured error, never guessed values. |

### Performance and quota

| ID | Requirement |
|---|---|
| NF-PRF-01 | Batch Sheets API calls and check official current quota guidance during release execution; do not assume quota. |
| NF-PRF-02 | Reuse last confirmed snapshot only with freshness indicator. |
| NF-PRF-03 | Home-load and save-time targets are not set; owner decides after Preview measurement. |

### Accessibility and internationalization

| ID | Requirement |
|---|---|
| NF-A11Y-01 | Main controls meet WCAG AA contrast; Brand v3 records contrast pairs. |
| NF-A11Y-02 | **Visible keyboard focus**, complete accessible names, wrapping text, and **screen-reader announcements**. |
| NF-A11Y-03 | Respect reduced motion. |
| NF-A11Y-04 | Transaction types are labeled with text, not color alone. |
| NF-A11Y-05 | Test 360×715 and 390×844, plus narrow/wide browsers. |
| NF-I18N-01 | All product strings use EN/ID keys in `spec/wording.txt`, then regenerate `apps/expo-compat/src/generated/wording.ts`. |
| NF-I18N-02 | Indonesian copy uses IDR; international copy uses USD; `/` is EN and `/id` is ID. |
| NF-I18N-03 | Product copy avoids hype and em dashes. |
| NF-CMP-01 | Web supports modern desktop and phone browsers. |
| NF-CMP-02 | Keep required Expo Android native host at `apps/expo-compat/android/`; Play target API follows current Play requirements if Play is chosen. |
| NF-CMP-03 | iOS is not supported in first release. |

### Usability evidence for this PRD

This document is intentionally a single page. It uses one main idea per section, a short contents list, plain typography, strong heading hierarchy, short paragraphs, explicit decision/evidence labels, tables with repeated column headings, and figures with text equivalents. The HTML generator adds keyboard focus, skip link, responsive tables, print styles, high-contrast mode support, and no external scripts/fonts. These features improve access; they do not replace user testing with people who have ADHD or dyslexia.

## 12. Billing and analytics

> **Boundary:** **Billing is server-authoritative and Web-only.** The existing Web credit rules apply to OCR for all registered users; the pilot invite does not waive them.

### Existing billing contract

Billing is server-owned and **Web-only**. Constants stay in `src/lib/billing/config.ts`; do not invent new prices, packages, entitlements, or native checkout. OCR uses the **existing Web credit rules** for every registered user. A pilot invite does not change feature access or waive those rules. A different credit balance does not mean a different feature set. Do not direct users to buy credits for unavailable functionality.

[Figure: Only confirmed Web payment grants credit](diagrams/rendered/atlas.html#fig-billing)

| Constant | Current configured value | Meaning |
|---|---:|---|
| `IDR_PER_CREDIT` | 150 | IDR per credit |
| `MIN_TOPUP_IDR` | 15,000 | Standard minimum |
| `INVITE_MIN_TOPUP_IDR` | 10,000 | Exclusive invitation minimum |
| `MAX_TOPUP_IDR` | 10,000,000 | QRIS maximum per payment |
| `CREDIT_TTL_DAYS` | 30 | Credit lot expiry |
| `REFERRER_PCT` | 20 | Referrer share |
| `REFERRED_BONUS_CREDITS` | 20 | Referred-user bonus |
| `LOW_CREDITS_WARN` | 10 | Low-credit threshold |
| `ORDER_TTL_MIN` | 60 | Existing GoPay manual order TTL |
| `IDR_TOPUP_PRESETS` | 15,000; 30,000; 50,000; 100,000 | Existing presets |
| `PLAN_STANDARD_UNITS` / `PLAN_PRO_UNITS` | 300 / 1,000 (environment defaults) | Fair-use quota; owner-set |
| Standard/Pro prices | 0 (environment defaults) | Owner-set; never infer a price from zero |

Existing provider contracts: GoPay manual and Kasera QRIS for IDR; Paddle for international plans; DOKU is disabled (`DOKU_PAYMENT_METHODS` is empty in the source PRD). Recheck current configuration and signed webhook behavior before any payment claim. Check entitlement before use, grant idempotently, spend atomically, and do not start a live purchase during this PRD work.

### Telemetry

| Allowed | Prohibited |
|---|---|
| Command type (`transaction.create`), result/error code, screen, task duration/failure/recovery, platform, app version | Amounts, transaction descriptions, merchant, statement contents, photos, account numbers, credentials, Google tokens, email in URL |

Verification logs never include financial payloads.

## 13. Evidence, release gates, and risks

> **Evidence:** **SHIP-01 is local evidence only. SHIP-02 is still open.** Android has its own signed physical-device gate; public Web needs separate approval.

### Channel gates

[Figure: Evidence advances; it does not authorize release](diagrams/rendered/atlas.html#fig-release)

| Gate | Evidence required | Current status in planning |
|---|---|---|
| SHIP-01: local Web candidate | Reproducible connected Expo Web at `/rn`, fresh browser reaches sign-in, no silent demo data, correct EN/ID privacy wording. | **Complete** in 07-03. **Local candidate only**. |
| SHIP-02: invite-only Web | Approved access-controlled HTTPS Preview; dedicated test account; sign-in, create/attach, confirmed writes, Drive receipt upload, OCR prefill, manual review/fallback and explicit approval, statement review, reload/unlink; account isolation, same-key retry, edits, parallel writers, dependency failures; no unsupported write path; rollback/shutoff. | **Open.** Not permission to invite. **Owner approval** required after evidence. |
| SHIP-03: Android | Signed, non-debuggable Expo host; physical phone; live consent/return, ledger, receipt scanning/review and permissions on isolated Preview; no localhost, dev client, ADB reverse, embedded credential or native checkout. | **Open.** Signing/distribution are owner-controlled. **Production mobile remains off**. |
| SHIP-04: channel go/no-go | Record support, rollback, and decision per channel. Beta requires owner approval. Public Web requires Google OAuth verification for actual scopes/domain, hosting eligibility, durable storage/encryption, provider quotas, support/deletion path, rollback, and separate owner approval. Android checks chosen distribution requirements, including Play if applicable. | **Open by channel.** No public release authorized. |

### First-release verification sequence

Use disposable synthetic test accounts and invented values. Compare each confirmed response to Sheet read-back. Do not store account identifiers or financial payloads in repository evidence.

1. Sign out and unapproved-user denial; explicitly create or attach a compatible Sheet.
2. Reload same workbook; create Cash Rp100,000; save Rp20,000 expense; verify Cash Rp80,000 and one row.
3. Save Rp10,000 income; verify Cash Rp90,000 and unchanged spending. Transfer Rp5,000 to savings; verify Cash Rp85,000, savings Rp5,000, unchanged spending. Correct expense to Rp18,000; verify Cash Rp87,000, spending Rp18,000.
4. With synthetic receipt images, prove OCR prefills editable values and unknown or flagged fields are handled without guesses or silent approval. Exercise a provider failure or refusal, manual fallback, and draft/discard without a transaction. Approve a Drive receipt once, retry the same key, read back one expense and one photo, and verify cross-user/workbook isolation and absence of raw OCR/debug payloads in telemetry. Prove the same Web entitlement and credit rules apply to invited users, with no charge for failed reads or discarded drafts and no duplicate charge on replay.
5. Import a selected statement row, reopen same file, verify duplicate is unselectable. Recheck expired preview and concurrent duplicate changes.
6. Test two distributed writers, lost response, storage failure, direct supported Sheet edit, stale version, account switch, workbook switch, logout and disconnect.
7. Confirm Sheet and Drive originals remain; next test user sees no previous snapshot, preview, or pending write.
8. Test bilingual main task with keyboard, screen reader, stale/unavailable recovery, denied permission, empty Inbox, narrow/wide layout.
9. Exercise Web pilot access shutoff, ledger-write kill switch, and rollback to last known-good artifact. Record separate invite-only and public Web go/no-go.
10. Only after Android owner-selected signing/distribution: repeat connected journey on signed physical device. No Metro, loopback, or dev bypass.

### Milestone evidence (do not overstate)

| Milestone | Recorded result | Evidence boundary |
|---|---|---|
| M1 local financial flow | LOCAL-01–06 passed. | Synthetic fixtures and emulator. |
| M2 Brand v3 | BRAND-01, BRAND-02, UI-01 passed. | Palette, target sizes, Web picker. |
| M3 application workflows | APP-01–10 passed; audit 10/10. | 18-screen synthetic local app and statement import. |
| M4 real data | DATA-01–14 passed under personal-only Sheet decision; audit 14/14. | Dedicated test account, connected Web and Android development. Does not prove live receipt approval/import or release build. |
| M5 native capabilities | NATIVE-01–04 passed; NATIVE-05 iOS deferred. | Android emulator/development evidence. |
| M6 marketing | Audit, positioning draft, landing rewrite recorded. | Marketing site evidence. |
| M7 release | 07-03 complete; 07-04 and 07-05 open in current state. | Local candidate only; Preview/Android gates remain. |

Compilation, mock success, emulator/device evidence, authenticated Preview, and production readiness are separate.

### Risks and mitigation

| Risk | Impact | Current mitigation / gate |
|---|---|---|
| Two server instances overwrite same Sheet | Lost/duplicated money | Prove durable distributed coordination or enforce single writer; otherwise reject writes. |
| Retry after Google account/workbook switch | Cross-user disclosure or wrong write | Bind pending operation to user + workbook; test stale queue after switch. |
| Google OAuth verification pending | Public Web blocked | Invite-only approved test cohort only; do not assume approval date. |
| Sheets quota | Writes fail under load | Batch calls, check current official limits, monitor provider errors. |
| Manual Sheet edits unreadable | App could misstate data | Structured `LEDGER_UNREADABLE` error; never infer unknown fields. |
| Beta user misunderstands billing | Unexpected charge/complaint | Do not direct to purchase unavailable feature; keep existing Web-only contract. |
| Prototype parity expectation | User expects unimplemented screen/behavior | Parity to 30-screen prototype is not a first-release gate; compare app to its own references. |
| Android signing/device unavailable | Android delayed | Web proceeds independently; owner controls signing/distribution. |

## 14. Open decisions

> **Open decision:** **Unresolved questions and feedback** are **not approved scope**. Use this section to discuss choices before changing the product or release plan.

1. Set proposed success targets for activation, first record, week-two return, task completion, and error recovery.
2. Set Home-load and save-time performance targets after Preview measurement.
3. Set Standard/Pro price and quota if/when authorized; current price defaults are not a usable price quote.
4. Confirm how to explain insufficient OCR credits and where to offer the existing Web top-up in the approved pilot. The existing credit rules apply to all registered users, and the invite does not create a billing exception.
5. Choose invited tester count and selection method.
6. Choose Android distribution (controlled APK or Play test) and confirm signing/package ownership.
7. Decide which secondary features (transfer, bill, savings, coaching, Space, top-up) can be advertised after corresponding Preview proof.
8. Approve final account-deletion wording and user support path.
9. Confirm whether Dimas and the operator personas are useful for owner-facing product documentation.
10. Validate or replace the hypothetical emotional curve with actual usability research.
11. Clarify the boundary between “no second authoritative financial ledger” and server-stored shared Space asset/goal records. Current decision: those Space records are separate from personal transaction ledger; do not broaden access or reinterpret as shared Sheet.
12. Confirm exact Preview host binding, test-user allowlist, and encryption only at the owner-approved live gate. No credentials in PRD or repository.
13. Agree whether statement/receipt journeys are in beta only after live proof; current plan requires that proof before advertising them.
14. Verify how the existing OCR entitlement and credit rules are enforced in connected Expo, and verify provider disclosure at the approved Preview gate. [OCR prefill is in this release’s scope](#receipt-extraction-reuse); that scope decision is not a go/no-go.

### Feedback: Money, Cash, and restarting

**Prototype feedback from Bagas, with one follow-up idea from Adit.** These notes are the original research record. The [v1.1 implementation requirements](#v11-implementation-requirements) specify what the app will build. Neither the notes nor the prototype proves release readiness.

**Main takeaway:** The [Money screen](diagrams/prototype-review/index.html#screen-money) uses similar rows for numbers that answer different questions: what I have now, what I can use after bills, what I already spent this cycle, and what I’ve set aside. Those numbers are not meant to be added together.

**Make the Money screen easier to read**

1. **Keep the big balance across wallets.** Bagas likes the headline showing what he has now.
2. **Try distinct cards instead of four nearly identical rows.** Give balance, forecast, spending, and savings separate labels and visual weight. The goal is to clarify what each amount means, not just to put a border around it.
3. **Keep the cycle view and add an obvious period picker.** Let users switch cycles or months. Which figures follow the selected period still needs a decision: historical spending and a current balance answer different questions.
4. **Keep “Left to 25 Dec,” but make the bill deduction explicit.** “After 2 bills” didn’t tell Bagas what had been subtracted. In the prototype example: **Rp2,840,000 across wallets − Rp800,000 in upcoming bills = Rp2,040,000 left until 25 Dec.** This is a forecast, not money already spent.
5. **Consider a “Bills to pay” view.** Show what’s due and which bills are included in the forecast, separately from recorded spending.
6. **Separate savings from cycle figures.** Give money already set aside its own area or headline number. It should not look like spending that resets with the cycle.

**Make it easier to reconcile and start again**

7. **Show transaction history** **by wallet**, especially **Cash**. Bagas wants to compare recorded cash activity with what he actually has on hand. One option is to open [Activity](diagrams/prototype-review/index.html#screen-activity) filtered to the selected wallet, while keeping the pencil on [Wallet balances](diagrams/prototype-review/index.html#screen-accounts) for editing wallet details.
8. **Offer a way to restart after missed entries.** Bagas said that reconstructing days or weeks of forgotten purchases can make him stop tracking altogether. His suggestion: enter the actual balance, see the difference, then choose whether to save one neutral adjustment entry. For example, **Rp100,000 recorded − Rp70,000 counted = Rp30,000 difference.** Don’t invent purchases, dates, or merchants, and don’t silently count the difference as spending. How adjustments affect totals is an open accounting decision.
9. Check **date and time** editing. Bagas could change the account but reported that he couldn’t change when the transaction happened. Adit flagged it as a likely bug. Verify date and time separately in the [prototype edit screen](diagrams/prototype-review/index.html#screen-edittx) and in Expo before calling it fixed or expanding the data contract.
10. **Explore gentle reminders.** Adit suggested a subtle app icon cue or a soft notification; Bagas liked the idea. Keep this separate from bill reminders and from reconciliation. If pursued, make it optional and easy to turn off, with no shaming labels or streak pressure.

**Unfinished suggestion:** Bagas mentioned “three big numbers,” starting with income, then revised his message to say he likes the current balance headline. Don’t assume a three-number header or which other numbers it should include.

### Sketches for discussion

These prototype-based mockups illustrate possible changes, not final screen layouts, product copy, or release commitments. Values are illustrative. Colored numbers match each highlight to its note. Bold phrases let you scan the main changes without reading the screenshots. The earlier hand-drawn wireframes are available under each concept.

[Figure: Money: from similar rows to clear categories](diagrams/rendered/atlas.html#fig-money-cards-sketch)

[Figure: Switch the period without changing today’s balance](diagrams/rendered/atlas.html#fig-cycle-picker-sketch)

[Figure: Show the bills behind money left to use](diagrams/rendered/atlas.html#fig-bills-forecast-sketch)

[Figure: Follow Cash from wallet to transaction](diagrams/rendered/atlas.html#fig-wallet-history-sketch)

[Figure: Restart after a gap without inventing purchases](diagrams/rendered/atlas.html#fig-cash-reset-sketch)

[Figure: Offer a reminder without making it an obligation](diagrams/rendered/atlas.html#fig-gentle-reminder-sketch)

## 15. Glossary and references

> **Guide:** **Use the glossary for terms and the references for source authority.** The copies embedded in this HTML support offline reading.

### Glossary

| Term | Meaning |
|---|---|
| Account | Place money is held (bank, wallet, cash, savings), not Google login identity. |
| Activity | Accepted income, expenses, and transfers. |
| Approval | Explicit user or owner confirmation, such as receipt approval or release go/no-go. |
| Connected app | Signed-in app reads/writes the user’s Sheet via server API. |
| Fixture | Synthetic development-only data. |
| Ledger | Accepted financial transactions. For personal records, the user’s Google Sheet is **canonical**. |
| Mate | Member invited to a Space. |
| Operation key | Unique write identifier that returns an existing outcome instead of applying twice. |
| Pending write | Sent or queued action not yet confirmed by server; bound to one user and workbook. |
| Preview (UI) | Temporary view before import/save; it does not itself change ledger. |
| Preview (environment) | Isolated HTTPS test environment before release. Context disambiguates these uses. |
| **Snapshot** | Last confirmed ledger state read by the app. |
| Space | Shared place for permitted assets/goals, not shared personal transactions. |
| Stale | Previously confirmed data that has not been refreshed successfully. |
| Touchpoint | Screen, page, or service encountered in a journey stage. |
| Workbook | User-owned Google Sheets file used as personal ledger. |

### Source of truth and references

Owner decisions and current release scope take priority in this order: `.planning/PROJECT.md`, `.planning/ROADMAP.md`, `.planning/STATE.md`, `.planning/CHARTER.md`; active release decisions in `.planning/phases/07-release-hardening/07-CONTEXT.md`; existing implementation/API/billing contracts; this PRD; historical design/factory plans. `spec/wording.txt` remains the source of all user-visible copy.

| Topic | Reference |
|---|---|
| Owner/project decisions | [Project](../.planning/PROJECT.md), [roadmap](../.planning/ROADMAP.md), [state](../.planning/STATE.md), [charter](../.planning/CHARTER.md) |
| Release gate and plan | [07 context](../.planning/phases/07-release-hardening/07-CONTEXT.md), [07-04 plan](../.planning/phases/07-release-hardening/07-04-PLAN.md), [07-03 summary](../.planning/phases/07-release-hardening/07-03-SUMMARY.md), [07-05 plan](../.planning/phases/07-release-hardening/07-05-PLAN.md) |
| Product/API/billing contract | [Software Factory context](themes/03-zippp-software-factory/zippp-context-for-claude.md) |
| Existing detailed source PRD | [Indonesian PRD source](PRD.id.md), [Indonesian HTML](PRD.id.html). Preserved; not overwritten. |
| Product copy | [wording.txt](wording.txt) |
| Documentation figures | [Diagram guide](diagrams/README.md), [figure atlas](diagrams/rendered/atlas.html) |
| Design authority | [Brand v3 JSON](../apps/expo-compat/src/design/brand-v3.colors.json), [UI tokens](../apps/expo-compat/src/ui/tokens.ts), [screen parity guide](../apps/expo-compat/design/SCREEN-PARITY.md) |
| Prototype | [Primary 30-screen HTML prototype](../apps/expo-compat/design/prototype.html), [screen-by-screen map](diagrams/prototype-review/index.html), [prototype builder](../apps/expo-compat/scripts/build-prototype.mjs) |
| Implementation | [Expo app screens](../apps/expo-compat/src/demo/screens/), [ledger commands](../src/lib/ledger/commands.ts), [connected writer](../src/lib/ledger/connected.ts), [Sheet format](../src/lib/ledger/sheet-format.ts), [Spaces](../src/lib/space/), [billing config](../src/lib/billing/config.ts) |
| Milestone audits | [M3 audit](../.planning/v3-MILESTONE-AUDIT.md), [M4 audit](../.planning/v4-MILESTONE-AUDIT.md) |

**Prototype boundary:** [Open the interactive prototype](../apps/expo-compat/design/prototype.html). It is a separate sample-data reference, not a connected account, not the app, and not evidence of backend or release behavior. The generated HTML PRD includes an offline interactive copy of the prototype, all 30 screen captures and the linked reference files. The Markdown source links to their repository originals.
