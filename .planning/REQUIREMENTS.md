# Requirements: M1

- [x] **LOCAL-01**: Actual loopback HTTP service; Expo emulator communicates with it, with no live external-service fallback.
- [x] **LOCAL-02**: Server validates manual income/expense and owns accepted totals; synthetic records persist across both app and server restarts.
- [x] **LOCAL-03**: Deterministic mock extraction creates pending Inbox receipt; review/correction and explicit approval are required before totals change.
- [x] **LOCAL-04**: Durable idempotency prevents duplicate accepted writes, including concurrent/retried approval and ambiguous responses.
- [x] **LOCAL-05**: Unauthenticated requests denied; two synthetic users and Spaces isolated; invalid account IDs, money, dates and requests rejected.
- [x] **LOCAL-06**: Applicable tests, typechecks, builds and observed emulator journey; report exactly what remains unverified.

Full future product scope is retained in PROJECT.md and ROADMAP.md; no future milestone is claimed complete by these checks.

## M2
- [x] **BRAND-01**: ZIPPP-only Brand v3 tokens and legacy aliases with readable shared controls.
- [x] **BRAND-02**: Render at 360×715 and 390×844 and compare affected screens against their references.
- [x] **UI-01**: One tested React DOM account selector with native behavior preserved.

## M3
- [x] **APP-01**: Persist local account creation and transfers, validate funds and ownership, and verify balances and Activity across retries and restarts.
- [x] **APP-02**: Persist transaction correction and explicit undo with verified balance effects, stale-write checks and receipt provenance.
- [x] **APP-03**: Persist cash flow cycle settings, bills and confirmed payment with recurring occurrence and replay checks.
- [x] **APP-04**: Persist a savings goal and verified internal contributions, preserving income and spending totals.
- [x] **APP-05**: Persist settings, opt-in coaching choices and well-being check-ins with isolation and unchanged financial records.
- [x] **APP-06**: Preview, review, and explicitly confirm local CSV/XLSX statement rows with duplicate and identity/Space checks.
- [x] **APP-07**: Verify local application navigation and loading, empty, error, offline and freshness states across financial workflows.
- [x] **APP-08**: Make Welcome and Initial setup reachable on mobile and verify their transition into the synthetic workspace.
- [x] **APP-09**: Verify the application screens against the visual references at 360 × 715 and 390 × 844 and record remaining deviations.
- [x] **APP-10**: Open and edit an unpaid scheduled payment from Cash flow. Update its forecast without creating a transaction, and preserve the separate Mark paid action.

### M3 traceability

| Requirement | Phase | Source plan | Status |
|---|---|---|---|
| APP-01 | Phase 3 | 03-01 | Complete |
| APP-02 | Phase 3 | 03-02 | Complete |
| APP-03 | Phase 3 | 03-03 | Complete |
| APP-04 | Phase 3 | 03-04 | Complete |
| APP-05 | Phase 3 | 03-05 | Complete |
| APP-06 | Phase 3 | 03-06 | Complete |
| APP-07 | Phase 3 | 03-07 | Complete |
| APP-08 | Phase 3 | 03-08 | Complete |
| APP-09 | Phase 3 | 03-09 | Complete |
| APP-10 | Phase 3 | 03-10 | Complete |

## M4
- [x] **DATA-01**: Verify the existing Web OAuth callback with synthetic provider responses. Invalid state, incomplete grants and unverified identities must not persist credentials or mint a session.
- [x] **DATA-02**: Verify authenticated use of the user's Sheets ledger and Drive files with user/Space isolation, explicit acceptance, safe retry/idempotency, cache expiry/invalidation/deletion and disconnect. No second authoritative ledger. Per-user ledger proven live (04-20) with synthetic isolation tests; Owner decision 2026-11-24: M4 accepts a personal-only Sheet ledger; shared Space assets are a separate non-ledger feature, revisited in a later milestone.
- [x] **DATA-03**: Verify the approved existing Web OAuth client establishes a real localhost browser session for a dedicated test account without opening Sheets or Drive.
- [x] **DATA-04**: Verify the existing Expo Web create-and-connect wizard with synthetic state and route checks; successful explicit creation connects the authenticated user's workspace.
- [x] **DATA-05**: Verify explicit app-created Sheet setup after authenticating, from Expo Web and native Android. The signed-in test user owns the created workbook; do not pre-create it manually. Track native iOS proof separately. 04-20 live Web create; 04-24 live native Android create (201) on the test account.
- [x] **DATA-06**: In the isolated localhost Sheet smoke server, concurrent and uncertain same-title submissions do not trigger a second create for the same user; confirmed retries only replay the matching current connection.
- [x] **DATA-07**: Observe a live disposable workbook created by the authenticated Expo Web wizard and reopened by Maestro, with ownership confirmed under the same test account.
- [x] **DATA-08**: The connected Expo Web Home, Sheet setup and shared sign-in shell render Brand v3 at both handset widths, verified with mock connected APIs.
- [x] **DATA-09**: Existing personal-expense workbook reconnect preserves My spending and known mappings without issuing a create or modifying Google workbook rows, verified with mocked provider responses.
- [x] **DATA-10**: Verify development-only native pairing, session revalidation and sign-out with synthetic data. Device restore must not show a workspace for a rejected credential. Keep production mobile disabled.
- [x] **DATA-11**: Verify native development first-workbook creation against synthetic data. A validated bearer selects the owner, only an explicit confirmation can create and an unconfirmed write cannot be repeated within the scratch run.
- [x] **DATA-12**: Sign in the real test account from native Android without a pairing code and revalidate the existing test Sheet without creating another workbook.
- [x] **DATA-13**: Verify Android's code-free development sign-in with synthetic consent and a one-time verifier-bound handoff through the existing Web callback, without enabling production mobile.
- [x] **DATA-14**: Verify the native existing-workbook picker in development. It must use only the bearer owner's candidates, require explicit choice, and save only ZIPPP connection metadata. Satisfied by the one-UI setup gate (04-20 live Android attach; route test).

## M5
- [x] **NATIVE-01**: Opt-in payment reminders on Android: turning Notifications on asks for permission (Android 13+) and saves the preference only when granted; denied and permanently denied are explained, with Open settings for the latter; local reminders are scheduled for unpaid bills with a reminder at 09:00 the day before (or the due day), kept in step with bill changes, and cancelled when turned off. No server push.
- [x] **NATIVE-02**: Camera reliability: a permanently denied camera permission shows a specific message and Open settings instead of a generic error; capture and gallery paths keep working.
- [x] **NATIVE-03**: Android permissions are only those the app uses in release (no microphone; overlay only in debug).
- [x] **NATIVE-04**: One batched Android device pass covers reminders, camera, Space and connected statement import against the synthetic fixture.
- **NATIVE-05 (deferred)**: iOS build and run. Owner decision: coming soon after the first release; not shipped or verified. Resume with Xcode or an approved EAS build path.

## v7 Requirements: First release

- [x] **SHIP-01**: Reproducibly build and serve the connected Expo Web app at `/rn` with the existing Next backend. A fresh browser reaches connected sign-in, never silently gets demo data, and lands back in the app after auth. Landing and bilingual privacy disclosures accurately describe the launch scope. Prep Google verification material without publishing or handling credentials.
- [ ] **SHIP-02**: An approved, access-controlled HTTPS Preview proves live Google sign-in, create/attach, confirmed ledger writes, manual receipt review and Drive storage, statement review, reload, and unlink without deleting Google data. Test isolation, same-key retries, edits, parallel writers and dependency failures; no financial facts are invented and no unsupported write path is shipped.
- [ ] **SHIP-03**: A signed, non-debuggable Android candidate using the existing Expo host passes consent/return, ledger and permissions checks on a physical phone against isolated Preview. No localhost, dev client, public deployment secret, or native checkout. Production mobile remains disabled.
- [ ] **SHIP-04**: Record go/no-go, support, and rollback per channel. Beta access requires owner approval; broad Web access requires Google OAuth verification for the current scopes, approved hosting/durable storage, and a separate go decision. Android also requires its own release proof and chosen distribution channel’s requirements, including Play checks if applicable.

### v7 traceability

| Requirement | Phase | Plan |
|---|---|---|
| SHIP-01 | Phase 7 | 07-03 |
| SHIP-02 | Phase 7 | 07-04 |
| SHIP-03 | Phase 7 | 07-05 |
| SHIP-04 | Phase 7 | 07-04 (Web), 07-05 (Android) |

## v9 queued requirements: fast v1.1 and free observability

- [ ] **FAST-01** (09-01): Record comparable Android startup, tap feedback, scroll and memory evidence on synthetic small/1k/5k histories. Approve budgets from release-like evidence, not debug PSS.
- [ ] **FAST-02** (09-02): Improve one measured bottleneck with before/after proof without changing financial results or disabling supported paths.
- [ ] **PAR-01** (09-03): Read-only v1.1 Transaction Details with eligible local Edit date, owner-approved access to broader edits, and confirmed Undo retained. No connected write enablement.
- [ ] **PAR-02** (09-04): Identify retained visual drift and verify the named owner-approved tranche against v1.1, preserving existing behavior and documenting gaps.
- [ ] **FRESH-01** (09-05): Refresh on return with a bounded read, explicit stale state and no pending mutation replay or cross-scope data. No SQL or persistent device read snapshot.
- [ ] **WORKBOOK-01** (09-06): Document and prove proposed warning-only managed tabs and copy guidance without altering existing workbooks, ownership, ledger format or release gates.
- [ ] **OBS-01** (09-07): Prove safe, scoped local liveness and error signals for app, Google, Redis and uncertain writes without leaking data or changing mutation behavior.
- [ ] **OBS-02** (09-08): Guide and verify owner-approved free monitoring setup, reversible private alerts, and only supported status claims. External activation, deployment and public status remain separately gated.
