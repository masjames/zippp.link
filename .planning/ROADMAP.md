# Roadmap: ZIPPP

## Completed prerequisites (M1 and M2)
M0 adoption is verified in onboarding/SUMMARY.md. M1 passed its local functional gates. M2 passed the palette and web picker gates.

### Phase 1: Persistent local financial flow
**Goal**: Manual expense and mocked receipt capture/review/approval work end to end in the Android emulator through a persistent local backend.
**Depends on**: M0 GSD adoption
**Requirements**: [LOCAL-01, LOCAL-02, LOCAL-03, LOCAL-04, LOCAL-05, LOCAL-06]
**Success Criteria**:
1. Expo writes manual expenses via HTTP; server validates requests, persists records and returns correct Home totals.
2. Both application and server restarts retain accepted records.
3. Deterministic mock extraction creates a pending receipt; correction and explicit approval create exactly one expense, including retry.
4. Two local identities and their Spaces remain isolated; unauthenticated/invalid requests fail safely.
5. External adapters cannot fall through to production and local persistence cannot become a production ledger.
6. Tests/typechecks/builds pass, and emulator/server evidence records the actual journey.
**Plans**: 1 plan
- [x] 01-01: Implement and verify local manual-entry and receipt flow.

### Phase 2: Brand v3
**Goal**: Apply the ZIPPP Brand v3 light roles and test UI SDK on one React DOM selector.
**Depends on**: Phase 1
**Requirements**: [BRAND-01, BRAND-02, UI-01]
**Success Criteria**: Canonical roles and legacy aliases coexist. Key controls meet contrast requirements. Screens are checked at both target sizes. Web switching, dismissal, focus, keyboard and touch pass with the native picker preserved.
**Plans**: 1 plan
- [x] 02-01: Integrate the palette and verify the expense account picker.

## v3 Application workflows (M3)

[M3 milestone audit](v3-MILESTONE-AUDIT.md) passed 10/10 requirements for synthetic local workflows.

- [x] **Phase 3: Application workflows** - Connect and verify the 18-screen app and statement import.

### Phase 3: Application workflows
**Goal**: Complete the local 18-screen app with consistent navigation, deterministic totals, and empty/loading/error/offline/freshness states. Includes Welcome, Setup, Home, Expense, Capture, Inbox, Review, Income, Activity, Transaction, Spending, Accounts, Cashflow, Payment, Savings, Coaching, Settings, and Well-being, plus CSV/XLSX import with review and duplicate handling.
**Depends on**: Phase 2
**Requirements**: [APP-01, APP-02, APP-03, APP-04, APP-05, APP-06, APP-07, APP-08, APP-09, APP-10]
- [x] 03-01: Connect accounts and transfers.
- [x] 03-02: Connect transaction corrections and undo.
- [x] 03-03: Connect cash flow settings and bill creation/payment.
- [x] 03-04: Connect savings goals and contributions.
- [x] 03-05: Persist settings, coaching choices and well-being check-ins.
- [x] 03-06: Connect CSV/XLSX statement import, review and duplicate handling.
- [x] 03-07: Verify the local app's navigation, loading, empty, error, offline and freshness states.
- [x] 03-08: Connect and verify the local mobile Welcome and Initial setup path.
- [x] 03-09: Finish the remaining screen comparisons at both target sizes and document deviations.
- [x] 03-10: Open and edit an unpaid scheduled payment and verify that the forecast changes without creating a transaction.

## v4 Real data integration (M4)

- [x] **Phase 4: Real data integration** - Authenticate and safely use user-owned Sheets and Drive without a second authoritative ledger.

### Phase 4: Real data integration
**Goal**: Verify auth, user Sheets/Drive, safe sync/retry/idempotency, cache TTL/invalidation/deletion, disconnect, and user/Space isolation.
**Depends on**: Phase 3
**Requirements**: [DATA-01, DATA-02, DATA-03, DATA-04, DATA-05, DATA-06, DATA-07, DATA-08, DATA-09, DATA-10, DATA-11, DATA-12, DATA-13, DATA-14]
- [x] 04-01: Verify the existing Web OAuth callback locally using synthetic provider and storage responses.
- [x] 04-02: Verify a live localhost Web OAuth session using the approved client and a dedicated test account. The owner completes consent before Maestro checks the session.
- [x] 04-03: Verify app-initiated Web create and connect with synthetic route and browser tests.
- [x] 04-04: Verify same-title create replay and ambiguous-outcome protection in the isolated localhost Sheet smoke runner.
- [x] 04-05: Observe a live app-created workbook from Expo Web and verify reconnection and reload after private test-account consent.
- Later plans closed the in-app Web and Android setup gates without a manually prepared workbook. This evidence is for development/test accounts, not release builds.
- [x] 04-06: Apply Brand v3 to connected Expo Web Home, Sheet setup and the shared shell; verify the actual exported routes with mock APIs.
- [x] 04-07: Preserve My spending on existing workbook reconnect and add a no-create localhost mode for the live verification.
- [x] 04-08: Pair and verify the native Expo development client using the existing device auth contract; prove Android restore and sign-out with synthetic data.
- [x] 04-09: Add explicit first-workbook creation for a paired native development device; verify scoped provider calls and native Android interaction with synthetic data.
- 04-10 (superseded): Manual pairing rehearsal kept as history; code-free live revalidation passed in 04-20.
- [x] 04-11: Code-free Android development sign-in via system Chrome and a one-time device-bound handoff; local and synthetic browser return verified.
- 04-12 (superseded): The one-UI setup gate replaced the old native workbook picker. Live Android attachment passed in 04-20.
- [x] 04-13: Connected ledger (write idempotency, cache, Drive receipts, disconnect, native UI); device and live proven in 04-19/04-20.
- [x] 04-14: One UI direction; shared `src/ui` layer (RN native + UI SDK web, agent bridge in dev).
- [x] 04-15: One UI split into 18 screen files over one store (`src/demo`), single `/demo` route kept (04-15-SUMMARY).
- [x] 04-15b: All one-UI controls are `src/ui` parts (`Tap`, `ChipGroup`, `TextField` variants); agent snapshot lists every control (04-15b-SUMMARY).
- [x] 04-16 (synthetic): Connected source: `/api/ledger` command API reusing the local-finance reducer with a user-Sheet storage adapter (tabs + `_ops` idempotency), cache.
- [x] 04-17 (synthetic): In-app Google sign-in (web cookie, native handoff), Sheet create/find, Drive receipts in Capture, disconnect in Settings.
- [x] 04-18: Web top-up in the new UI (server billing unchanged, Web only).
- [x] 04-19: Tar backup, then delete old Expo screens, native-account, Next `/app/**`.
- [x] 04-24: Live in-app Sheet create from native Android; return-link fix (04-24-SUMMARY).
- Audit: [v4-MILESTONE-AUDIT.md](v4-MILESTONE-AUDIT.md), passed 14/14 (DATA-02 under the personal-ledger scope decision).
- [x] 04-23: Durable create-once guard for the ledger Sheet (04-23-SUMMARY).
- [x] 04-22: Statement import into the connected Sheet (04-22-SUMMARY).
- [x] 04-21: Spaces and top-up in the one UI, photo retry proven on device (04-21-SUMMARY).
- [x] 04-20: Live Google pass on the test account, Web and Android: create, RAW write, attach, Drive photo, disconnect (04-20-SUMMARY).
- [Phase 4 verification](phases/04-real-data-integration/04-VERIFICATION.md) records the audited scope. M7 verifies advertised connected release journeys, not blanket parity with local fixtures.

## Post-M4 order (owner, 2026-11-24: "do it all in order and based on priority")
1. Production blockers (M7 scope, engineering only): [x] 07-01 Sheets efficiency and edit-safety.
2. [x] 07-02 M7 hardening review of M4 additions: security, accessibility.
3. [x] 05-01 M5 native: reminders, camera states, permissions, batched Android emulator pass (including Space and statement flows against fixtures). iOS (NATIVE-05) is deferred by the owner and is not a first-release blocker.
4. [x] M6 marketing site: 06-01 audit and fixes, 06-02 positioning draft, 06-03 landing rewrite per owner decisions.

## v7 First release (M7)

- [ ] **Phase 7: Release hardening** - Get the connected app into users’ hands without waiting for iOS.

### Phase 7: Release hardening
**Goal**: Make the existing connected Expo app shippable. Target an invite-only Web beta first, then a signed Android beta when it passes its own gate. Web need not wait for Android. Public release and production changes require separate owner approval.
**Depends on**: Phase 4 (audited); 07-01 and 07-02 are completed prerequisites.
**Requirements**: [SHIP-01, SHIP-02, SHIP-03, SHIP-04]
**Success Criteria**:
1. A clean build serves the connected Expo export under `/rn` with the existing Next backend; no sample workspace can masquerade as a connected account. Public claims and privacy copy match the first-release behavior.
2. On an approved isolated HTTPS environment, the core Web journey persists exactly the money the tester confirms, survives retries and reloads, remains isolated, and has a tested shutoff. No broad access before Google OAuth verification and owner approval.
3. A signed non-debuggable Android candidate runs the connected journey on physical hardware without Metro, ADB reverse, loopback URLs or embedded credentials. Play requirements and the distribution path are checked separately.
**Plans**: 3 plans, sequential, one active at a time
- [x] 07-03: Build and verify the connected Web release candidate locally; prepare provider and privacy prerequisites. [Evidence](phases/07-release-hardening/07-03-SUMMARY.md).
- [ ] 07-04 (blocked): Close ledger safety gaps and verify the gated Web beta with test accounts. The [local two-writer no-go](phases/07-release-hardening/07-04-VERIFICATION.md) remains open.
- [ ] 07-05: Prepare Android Release for isolated Preview, verify a signed build on a physical phone, and record the Android go/no-go.

## v8 Prototype v1.1 product implementation

### Phase 8: Prototype v1.1 in Expo
**Goal**: Build the complete v1.1 prototype behavior into the shared Expo app, then verify locally and prepare a non-destructive cleanup. This is product development, not release approval.
**Dependencies**: 07-03 local Web baseline is available. Phase 07 live Preview and Android release are paused; 07-04 local write safety remains a dependency for connected Cash adjustments.
**Plans**: Sequential, one active at a time. Follow-up scope is in the [implementation proposal](phases/08-prototype-v1-1/08-IMPLEMENTATION-PROPOSAL.md).
- [x] 08-01: Apply the Pen visual design to Today, Money, Cash flow and Activity; verify the reconciled forecast and included bills over real local HTTP. [Local Web evidence](phases/08-prototype-v1-1/08-01-SUMMARY.md); focused Android evidence is recorded under 08-05.
- [x] 08-02: Browse recorded spending by payday cycle or month and open the matching Activity entries. [Local Web evidence](phases/08-prototype-v1-1/08-02-SUMMARY.md).
- [x] 08-03: Wallet history, rename and eligible expense date-only edit. [Local Web/API evidence](phases/08-prototype-v1-1/08-03-SUMMARY.md); new connected writes remain blocked.
- [x] 08-04: Count, compare and confirm one neutral Cash adjustment over real local HTTP. [Local Web/API evidence](phases/08-prototype-v1-1/08-04-SUMMARY.md); connected writes remain blocked.
- [x] 08-05: [Bounded local v1.1 verification](phases/08-prototype-v1-1/08-05-SUMMARY.md), accepted with documented Android connected Space/auth, TalkBack, and retained-flow gaps. No release approval.

## v9 Fast v1.1 and free observability

### Phase 9: Fast v1.1 and free observability
**Goal**: Measure and improve startup, responsiveness and RAM; align retained Expo surfaces to Pen v1.1; make data freshness and workbook editing understandable; and prepare a no-cost monitoring stack.
**Depends on**: Phase 8 bounded local verification. Local Phase 9 work requires an owner-selected card. The 07-04 writer-safety no-go still blocks connected writes; approved HTTPS Preview and 07-05 signed physical/distribution gates remain separate. Only 09-01 is active; no release or provider work is activated.
**Requirements**: [FAST-01, FAST-02, PAR-01, PAR-02, FRESH-01, WORKBOOK-01, OBS-01, OBS-02]
**Success Criteria**:
1. Reproducible release-like Android perf/RAM evidence and approved budgets, followed by a measured improvement and financial correctness regression checks.
2. Transaction Details follows the agreed date-only default and the retained-screen tranche is named, compared and verified without losing working flows.
3. Foreground refresh is bounded/read-only and honest about stale data; proposed Sheet warnings and copy guidance preserve ownership and do not stand in for writer safety.
4. Safe local health/error signals and verified free-tool instructions; external alerts or a public status page require their own approvals and actual evidence.

**Plans**: 8 plans, one active card at a time. The existing Luna panes can run independent build, fixture, and QA work in parallel. Account-only owner prep does not activate tooling.
- [ ] 09-01: Establish Android speed and RAM baseline
- [ ] 09-02: Improve the measured bottleneck
- [ ] 09-03: Match v1.1 Transaction Details and date correction
- [ ] 09-04: Audit and align the retained screens
- [ ] 09-05: Refresh on return and keep data scoped
- [ ] 09-06: Make the workbook editing boundary clear
- [ ] 09-07: Instrument critical paths privately
- [ ] 09-08: Set up the free operator tools and status page

[Phase 09 context](phases/09-fast-v1-1-and-observability/09-CONTEXT.md) · [Owner setup guide](phases/09-fast-v1-1-and-observability/09-08-SETUP-CHECKLIST.md)

## Deferred from the first release
- **iOS is coming soon.** No iOS build, device verification, App Store submission, or promised date in M7.
- Proposed scope cuts for speed: Android payment-notification capture (distinct from bill reminders), new extraction or billing work, shared financial ledger, full visual parity, marketing expansion, and provider migrations. Existing tested features are not removed by this plan; only advertise/release journeys that pass their gates.
