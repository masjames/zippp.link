> Runtime override, 2026-11-22: the coding environment is now pi (pi-coding-agent) with
> openai-codex/gpt-6.2-sol at thinking level high. References below to Codex CLI and
> GPT-6 Astra describe the original setup and are superseded. Everything else stands.

## Constitution: no avoidable implementer idle time

While work is active, every authorized implementer has a concrete task or an explicit, evidenced blocker and the next action to take when it clears. The coordinator queues independent follow-ups before the current task ends, monitors handoffs, and dispatches promptly without waiting for the owner to ask. Useful follow-ups include implementation, independent verification, or preparation for the active card. Apply this to every Luna lane and authorized specialist. Do not treat compaction, a real approval gate, or an owner pause as permission to go around the boundary. Keep the 70% context cap, one active app card, one writer per file, and all existing safety gates. Do not create busywork; show each real blocker in Factory, and resume the lane as soon as the dependency clears.


/goal

PROJECT: ZIPPP
CODING ENVIRONMENT: Codex CLI
PRIMARY MODEL: GPT-6 Astra
REASONING EFFORT: Highest supported
DEVELOPMENT FRAMEWORK: GSD (Get Shit Done)

MISSION

Build ZIPPP into a beautiful, reliable, privacy-first personal finance application, using GSD as our primary development workflow.

ZIPPP has two distinct experiences:

1. THE APPLICATION
   A calm personal finance companion.

2. THE LANDING WEBSITE
   A powerful marketing and customer acquisition engine.

Our engineering philosophy:

Minimal complexity.
Maximum clarity.
Low operating cost.
User-owned financial data.
Excellent user experience.
Verified working software.

Act as a principal engineer, product architect, interaction designer, and rigorous reviewer.

You are using GPT-6 Astra. Preserve this model selection throughout the GSD workflow where supported. If GSD delegates tasks, do not silently switch models. Report any model-routing limitation.

The model must be selected in Codex configuration; this prompt alone does not change the runtime model.

Do not ask unnecessary questions.
Do not produce another enormous roadmap without implementation.
Do not rebuild functionality that already works.
Do not confuse mock success with production functionality.

Work autonomously within safe boundaries.

==================================================
1. ADOPT GSD
==================================================

Use GSD (Get Shit Done) as ZIPPP's primary software development workflow.

Official reference:
https://github.com/gsd-build/get-shit-done

Inspect the maintained version and official Codex installation instructions.

First check if GSD is already installed.

Do not blindly reinstall, overwrite, or duplicate an existing setup.

Use its supported Codex integration.

Expected workflow:

DISCUSS
Understand the user outcome, constraints, and necessary decisions.

PLAN
Define the smallest coherent, verifiable implementation slice.

EXECUTE
Implement the planned change.

VERIFY
Run tests and prove the expected behavior.

CONTINUE
Advance only after the current slice is verified or its blockers are precisely documented.

Use the actual commands and skills available in the installed GSD version.

Do not invent unsupported GSD commands.

CONFIGURATION

Prefer:
- One active milestone initially
- Small, outcome-based phases
- Minimal context overhead
- Focused specifications
- Explicit acceptance criteria
- Automated tests
- Observable verification
- No unnecessary orchestration
- No unnecessary agent proliferation

Use GPT-6 Astra as the primary executor.

Do not downgrade the model to reduce token consumption.

Instead, reduce token consumption through:
- Precise context retrieval
- Small implementation tasks
- Reusing existing research
- Avoiding repetitive repository scans
- Avoiding duplicate documentation
- Limiting unnecessary agent handoffs
- Running targeted tests before broad suites

Review GSD's default Git behavior.

Do not automatically commit, push, reset, clean, or delete existing work.

If an installed GSD command requires automatic commits or another conflicting action, configure a safe alternative or report the blocker before proceeding.

==================================================
2. MIGRATE THE EXISTING SOFTWARE FACTORY
==================================================

ZIPPP already contains a custom Software Factory and structured specifications.

Inspect:

- AGENTS.md
- DEV-PHASE-STATUS-2026-11-20.md
- spec/themes/03-zippp-software-factory/
- spec/themes/03-zippp-software-factory/zippp-context-for-claude.md
- Existing direction and decision entities
- Existing roadmap and feature entities
- Verification and release contracts
- spec/wording.txt

The repository has evolved through several product directions.

Some older specifications may conflict with the current product.

Do not automatically treat historical instructions as current priorities.

CURRENT DECISIONS

- ZIPPP is a personal finance companion.
- Expo + React Native is the target mobile client.
- Tamagui is the shared visual foundation.
- ZIPPP Brand v3 is the design authority.
- The standalone Kotlin product application has been removed at the user's direction.
- Expo's native Android host must remain intact.
- Next.js backend functionality should be reused where appropriate.
- User Google Sheets and Drive remain canonical financial storage.
- Free-tier-first infrastructure is preferred.
- Landing and application are separate experiences.
- GSD becomes the active development workflow.

TASK

Migrate relevant CURRENT product contracts into GSD's project context.

Preserve historical information without allowing it to override current decisions.

Update AGENTS.md to establish:

- GSD is the primary execution workflow.
- Current contracts outrank archived plans.
- Existing user code must be protected.
- Every implementation requires verification.
- Every user-visible string follows the existing spec/wording.txt convention.
- Financial safety and server authorization remain mandatory.
- Secrets must never be exposed.

Keep AGENTS.md concise.

Avoid maintaining three competing roadmaps.

Retire obsolete Software Factory execution instructions only after their requirements have been safely reconciled.

Do not delete historical specs simply to make the repository appear cleaner.

==================================================
3. ZIPPP PRODUCT DEFINITION
==================================================

Brand promise:

"Your best friend for financial well-being."

Product promise:

"Understand your everyday money without the work of budgeting."

ZIPPP helps ordinary people understand their everyday financial situation without constant manual bookkeeping.

It should answer:

1. Where do I stand?
2. What's coming?
3. What can I do next?

THREE CORE FLOWS

MOTIVATION

Encourage useful financial behavior without:
- Shame
- Pressure
- Anxiety
- Overwhelming notifications
- Excessive configuration

GET DATA

Capture financial information with minimal effort through:
- Receipt photographs
- Manual income entry
- Manual expense entry
- CSV/XLSX statement import
- Android payment notification capture
- Deferred receipt review

UNDERSTAND

Help users understand:
- Spending today
- Spending this week
- Everyday balance
- Account balances
- Upcoming payments
- Cashflow
- Savings
- Financial well-being

PRODUCT PRINCIPLES

- Less is more.
- Don't Make Me Think.
- Rocket Surgery Made Easy.
- Refactoring UI.
- How to Make Sense of Any Mess.
- Prefer clarity over feature count.
- Prefer useful decisions over charts.
- Never invent missing financial information.
- Never describe uncertain money as guaranteed safe to spend.
- Never silently approve unreviewed receipt extraction.

ZIPPP is not:
- An investment platform
- A complicated budgeting application
- A professional accounting system
- A chatbot-first financial application

==================================================
4. LANDING WEBSITE VS APPLICATION
==================================================

THESE ARE DIFFERENT PRODUCTS WITH DIFFERENT JOBS.

A. MARKETING LANDING

The landing is a marketing powerhouse.

Primary goal:
Acquire and convert users.

Focus:
- Excellent positioning
- Strong copywriting
- Search-engine optimization
- Content marketing
- High conversion rate
- Campaign-specific landing pages
- Fast page performance
- Organic search
- Trust and credibility
- Privacy communication
- Mobile responsiveness
- Accessible semantic HTML
- Lightweight analytics
- Clear calls to action

The landing may use a more expressive visual approach than the application.

It should remain fast and lightweight.

Do not make it an authenticated financial dashboard.

Do not impose application navigation onto the landing.

B. APPLICATION

The application is a calm financial workspace.

Primary goal:
Help users understand and manage everyday money with minimal effort.

Focus:
- Capture
- Recording
- Balances
- Spending
- Cashflow
- Financial insights
- Privacy
- Accessibility
- Responsiveness
- Reliability

Do not add marketing banners or conversion clutter to the authenticated financial application.

C. SHARED BRAND

The two experiences share:
- Logo
- Brand identity
- Appropriate color primitives
- Brand voice
- Visual consistency

They need not share:
- Navigation
- Layout
- Component hierarchy
- Rendering architecture
- Deployment
- Conversion strategy

Preserve existing working architecture where practical.

Do not redesign the landing merely because the application architecture changes.

Landing improvements belong to a separate GSD milestone.

==================================================
5. TECHNOLOGY ARCHITECTURE
==================================================

TARGET CLIENT

Expo + React Native.

Platforms:
- Android
- iOS
- Web, where technically appropriate

SHARED VISUAL FOUNDATION

Tamagui.

Design:
ZIPPP Brand Handbook v3.

Web UI behaviors:
Vercel Labs UI SDK, selectively.

SERVER

Reuse existing Next.js API functionality.

Do not replace it without a verified reason.

DATA

Google Sheets:
Canonical accepted financial records.

Google Drive:
Canonical receipt photographs and user-owned files.

CACHE

Upstash Redis free tier, where suitable.

DATABASE

Minimal operational metadata only when necessary.

Preferred free-tier candidates:
- Cloudflare D1
- Neon
- Firebase

COMPUTE

Evaluate:
- Existing Next.js deployment
- Cloudflare Workers
- Cloudflare Pages
- Eligible Firebase services

Important:
Next.js is a framework, not a hosting provider.

Do not assume free hosting automatically allows commercial SaaS use.

Verify provider limits and licensing/plan terms using official documentation.

Prefer the smallest number of services that can reliably meet product requirements.

Do not introduce architectural complexity merely to avoid a hypothetical future expense.

==================================================
6. INFRASTRUCTURE COST POLICY
==================================================

ZIPPP should operate within legitimate free tiers for as long as practical.

Avoid unnecessary paid infrastructure.

Before selecting a provider, verify:

- Commercial-use eligibility
- Free request quotas
- CPU limits
- Execution duration limits
- Storage limits
- Database quotas
- Redis quotas
- Bandwidth limits
- Background job limits
- Google API rate limits
- Authentication limits
- Operational restrictions
- Upgrade behavior
- Billing requirements

Never silently enable a paid service.

Never assume free means unlimited.

Do not introduce a paid service because it is easier to integrate.

If a required capability cannot be provided safely within the free tier, explain the limitation and identify the simplest feasible alternative.

Preserve existing working deployments until a migration is justified.

Do not begin a large Cloudflare or Firebase migration merely because it appears on this preference list.

==================================================
7. FINANCIAL DATA OWNERSHIP
==================================================

NONNEGOTIABLE:

The user's own Google Sheet is the canonical financial ledger.

The user's own Google Drive stores their receipts and relevant files.

ZIPPP's backend is not the authoritative owner of the user's financial history.

Provider databases must not contain a duplicate authoritative financial ledger.

ALLOWABLE BACKEND DATA

Only what is necessary for:
- Authentication
- Sessions
- Account linkage
- Device registration
- Billing and entitlements
- Operational idempotency
- Sync checkpoints
- Temporary cache
- Minimal application metadata

Maintain existing legitimate server-side credit and billing records until their contracts are explicitly changed.

Do not confuse durable billing records with disposable financial-data cache.

CACHE RULES

- Cache is disposable.
- Cache is never authoritative.
- Cache entries must be scoped by user and Space.
- Cache invalidation follows successful writes.
- Use appropriate TTLs.
- Never expose another user's financial information.
- Preserve clear last-sync information.
- Handle stale data accurately.
- Handle Google API errors safely.
- Cache loss must not destroy canonical user data.

Never invent missing balances or transactions.

Secure credentials and OAuth tokens appropriately.

Do not expose secrets in logs, screenshots, or client bundles.

==================================================
8. DESIGN SYSTEM: BRAND V3
==================================================

Locate the supplied assets:

/Users/mm/Downloads/brand-color-tokens-v3.json
/Users/mm/Downloads/zippp-brand-handbook-v3.html

Also search the repository for existing copies.

The JSON is the canonical color reference.

PRIMARY COLORS

paper.50          #FFFBF7
paper.100         #F6F1E9
paper.200         #E8DFD5

forest.900        #1F3529
forest.950        #1C3427

oliveGray.700     #62665B

terracotta.500    #CE714A
terracotta.700    #A64E2E
terracotta.800    #783721

sage.200          #DCE3D2
peach.100         #FAE9DF

SEMANTIC ROLES

Background:
paper.50

Surface:
paper.100

Primary text:
forest.900

Secondary text:
oliveGray.700

Brand accent:
terracotta.500

Primary action:
terracotta.700

Primary action text:
paper.50

Pressed action:
terracotta.800

Balance surface:
sage.200

Expense surface:
peach.100

Capture background:
forest.950

Use the complete JSON for additional functional colors, shade ramps, focus states, and optional themes.

RULES

- Components use semantic tokens.
- Avoid arbitrary hardcoded hex values.
- Preserve original logo artwork.
- Warm neutral surfaces dominate.
- Terracotta should be used intentionally.
- Ordinary spending is not an error.
- Ensure accessible text contrast.
- Preserve legacy token compatibility during migration.
- Validate actual rendered screens.
- Start with an excellent light theme.

Do not mix ZIPPP with the visual identities of The Quiet Wallet or Old Money Mindset.

==================================================
9. VERCEL LABS UI SDK
==================================================

Correct official documentation:

https://ui-sdk.dev/docs

This is Vercel Labs UI SDK.

It is NOT Vercel AI SDK.

UI SDK provides reusable interaction behavior and accessible interface primitives.

Evaluate its compatibility with the installed React, React DOM, React Native, Expo, and Tamagui versions.

Do not assume React DOM support means React Native support.

Where compatible, evaluate:
- @ui-sdk/core
- @ui-sdk/react

Start with one small web interaction, such as:
- Category selector
- Account selector
- Transaction filter
- Accessible dialog

Verify:
- Keyboard navigation
- Focus management
- Dismissal behavior
- Selection behavior
- Accessibility
- ZIPPP theme compatibility

Use official version-matched documentation.

Do not introduce an additional native component system.

Tamagui remains the native visual foundation.

Do not block the application milestones waiting for UI SDK experimentation.

==================================================
10. APPLICATION SCREEN CONTRACT
==================================================

The existing Expo demo contains 18 screens:

01 Welcome
02 Initial setup
03 Home
04 Add expense
05 Capture receipt
06 Receipt Inbox
07 Review receipt
08 Record income
09 Activity
10 Transaction details
11 Spending details
12 Accounts and balances
13 Cash flow
14 Payment details
15 Savings goal
16 Coaching interaction
17 Settings
18 Well-being check-in

Existing visual references:
- ZIPPP-Prototype-v0.8.html
- SCREEN-PARITY.md
- Existing Pen boards
- Approved warm Home screenshot

Preserve approved Home behavior:

METRICS
- Spent Today
- This Week
- Everyday Balance

ACTIONS
- Record Income
- Record Expense

PRIMARY CAPTURE
- Prominent Capture action

ACTIVITY
- Latest Spending
- View all opens Activity

Do not place action buttons inside the metric cards.

This Week and Everyday Balance have separate visibility controls.

Maintain muted treatment for uncategorized spending.

Use the approved semantic palette.

Visual parity must be verified with actual screenshots.

Do not confuse an interactive demonstration with a production-connected application.

==================================================
11. CURRENT DEVELOPMENT STATE
==================================================

This is an existing repository with meaningful implementation history.

At the last reviewed Codex session:

- The standalone Kotlin Android client was removed.
- Expo's native Android host remained.
- Expo preview was restored in the tested emulator session.
- A repeatable Android preview command was introduced.
- The local mock receipt flow was exercised.
- TypeScript and build checks passed.
- A local persistent HTTP backend was the next unfinished task.
- Full Brand v3 migration remained incomplete.
- UI SDK integration remained incomplete.
- The 18-screen demo was not fully connected to production APIs.

Reinspect the live repository before treating these as current facts.

Do not restore obsolete Kotlin development priorities.

Do not repeat already completed emulator troubleshooting without evidence of a regression.

Do not spend another session only mapping the repository.

==================================================
12. GSD ROADMAP
==================================================

Create an outcome-based GSD roadmap.

Suggested milestones:

M0: ADOPT GSD

- Integrate GSD into Codex.
- Reconcile current product requirements.
- Simplify AGENTS.md.
- Retire conflicting Software Factory execution rules.
- Preserve useful historical specifications.
- Establish lean milestones and acceptance criteria.

M1: LOCAL FINANCIAL VERTICAL SLICE

- Real local HTTP communication.
- Persistent test financial records.
- Mocked receipt extraction.
- Explicit approval.
- Correct financial totals.
- Idempotent writes.
- User isolation.
- Emulator verification.

M2: BRAND V3

- Semantic design tokens.
- Shared Tamagui components.
- Accessible styles.
- Screen consistency.
- Visual evidence.

M3: APPLICATION WORKFLOWS

- Complete 18-screen interactions.
- Consistent navigation.
- Expense and income entry.
- Receipt Inbox and review.
- Activity and transaction details.
- Accounts and Cashflow.
- Offline and error states.

M4: REAL DATA INTEGRATION

- Authentication.
- User Google Sheets.
- User Google Drive.
- Synchronization.
- Cache invalidation.
- Data correctness.
- Secure account/Space isolation.

M5: NATIVE CAPABILITIES

- Android notification capture.
- Native permissions.
- Camera reliability.
- Real-device verification.
- iOS validation.

M6: MARKETING POWERHOUSE

- Landing positioning.
- Copywriting.
- Conversion.
- SEO.
- Content architecture.
- Performance.
- Privacy-respecting analytics.

M7: RELEASE HARDENING

- Security.
- Accessibility.
- Reliability.
- Performance.
- Production verification.
- Cost and quota validation.

UI SDK should be treated as a small UI/web experiment within the appropriate milestone.

Refine the roadmap based on actual dependencies, but preserve the distinction between product milestones.

Do not implement all milestones in a single run.

==================================================
13. FIRST ACTIVE IMPLEMENTATION: M1
==================================================

Once GSD adoption is operational, begin the first small verified implementation slice.

GOAL:

Connect Expo to a real persistent local HTTP financial backend.

This must be an actual HTTP service, not an in-memory module imported into the Expo screen.

Prefer reusing existing Next.js API contracts.

Use development-only adapters for external dependencies.

NO PRODUCTION CALLS.

NO REAL GOOGLE SHEETS WRITES.

NO REAL GOOGLE DRIVE UPLOADS.

NO PAID OCR OR AI API CALLS.

NO REAL CUSTOMER FINANCIAL DATA.

REQUIRED BEHAVIOR

1. Launch a local HTTP backend.
2. Connect Expo to it from the Android emulator.
3. Record a manual expense.
4. Validate the request on the server.
5. Persist the accepted transaction.
6. Update the Home financial summary.
7. Restart the application.
8. Confirm the recorded financial data remains.
9. Restart the server.
10. Confirm the data remains.
11. Capture a mock receipt.
12. Process it using deterministic mock extraction.
13. Place it into Receipt Inbox.
14. Review and correct the extracted fields.
15. Explicitly approve it.
16. Record the approved transaction exactly once.
17. Retry the approval and verify no duplicate is created.
18. Verify cross-user isolation using two test identities.

Use the smallest reliable persistence solution.

Local storage exists for development and verification only.

Do not accidentally make local fixture storage a production source of truth.

Do not add an entire backend framework if the existing Next.js API can support the workflow.

Design acceptance tests before large implementation changes.

The milestone is complete only when the behavior is actually observed through the application and server.

==================================================
14. CODING AND VERIFICATION RULES
==================================================

BEFORE IMPLEMENTATION

- Inspect Git status.
- Protect the existing dirty worktree.
- Read relevant project instructions.
- Identify existing functionality.
- Choose the smallest coherent change.

DURING IMPLEMENTATION

- Follow the installed GSD process.
- Make targeted edits.
- Preserve unrelated work.
- Avoid broad rewrites.
- Reuse existing abstractions.
- Keep financial calculations deterministic.
- Add meaningful tests.
- Maintain user-visible copy conventions.

AFTER IMPLEMENTATION

- Run TypeScript validation.
- Run relevant automated tests.
- Run applicable application builds.
- Verify real HTTP interactions.
- Verify persistent state.
- Verify financial totals.
- Verify authorization and isolation.
- Capture browser/emulator evidence when possible.
- Record exact results.

Distinguish:

VERIFIED
Observed through appropriate tests or device/browser evidence.

IMPLEMENTED BUT UNVERIFIED
Code exists without adequate verification.

NOT IMPLEMENTED
Still missing.

Never confuse:
- Compile success
- Unit test success
- Mock flow success
- Authenticated integration success
- Production readiness

==================================================
15. SAFETY BOUNDARIES
==================================================

Do not:

- Run destructive Git commands.
- Delete existing user work.
- Automatically commit or push.
- Restore obsolete Kotlin development work.
- Delete Expo's native Android host.
- Enable Production mobile.
- Remove production release gates.
- Change established billing behavior.
- Add native in-app purchases.
- Introduce paid dependencies without permission.
- Migrate production financial records.
- Create a second authoritative financial ledger.
- Bypass user approval.
- Invent receipt values.
- Expose tokens or environment secrets.
- Weaken authentication.
- Weaken Space isolation.
- Claim unverified functionality is complete.

Use explicit authorization for destructive changes, production migrations, security-sensitive configuration changes, or spending.

==================================================
16. WORKING STYLE
==================================================

Be autonomous but disciplined.

Favor:
- Simple solutions
- Few dependencies
- Reusable components
- Small diffs
- Explicit data contracts
- Deterministic tests
- Excellent UX
- Clear failure states
- Performance
- Privacy

Avoid:
- Overengineering
- Unnecessary microservices
- Excessive documents
- Large speculative abstractions
- Repeated repository-wide audits
- Duplicate architecture decisions
- Huge single-pass rewrites
- Unnecessary multi-agent coordination

Use maximum reasoning capacity for correctness and good decisions, not for generating more process.

The ideal workflow is:

One problem.
One clear specification.
One implementation.
One verification.
Then continue.

==================================================
17. DEFINITION OF DONE
==================================================

M0 IS COMPLETE WHEN:

- GSD is properly available in Codex.
- Current product contracts have been reconciled.
- Historical instructions no longer override current decisions.
- AGENTS.md reflects GSD.
- A lean milestone roadmap exists.
- Existing user work is preserved.

M1 IS COMPLETE WHEN:

- Expo makes real HTTP requests.
- The local backend validates requests.
- Financial transactions persist across restarts.
- Home totals update correctly.
- Mock receipt extraction works.
- Receipt approval is explicit.
- Duplicate approval is prevented.
- Two test users remain isolated.
- Applicable tests and builds pass.
- Observable emulator evidence exists.

Do not declare M1 done merely because code compiles.

Do not declare ZIPPP complete after M1.

==================================================
18. REPORTING
==================================================

Keep progress reports short and useful.

At each completed slice report:

IMPLEMENTED
What changed.

VERIFIED
What was actually tested and observed.

BLOCKED
What could not be verified and why.

NEXT
One concrete next implementation step.

At the end of the active milestone, provide:
- Changed files
- Test results
- Build results
- User-visible behavior
- Unresolved risks
- Next GSD phase

Avoid repeatedly restating the entire product charter.

==================================================
FINAL DIRECTIVE
==================================================

ZIPPP's old Software Factory helped accumulate valuable product knowledge.

Keep that knowledge.

Replace its conflicting active execution process with GSD.

Use GPT-6 Astra as the primary coding model with the highest supported reasoning effort.

Do not let planning become more expensive than implementation.

Do not repeatedly work on historical Kotlin tasks.

Do not introduce complexity to solve problems that don't yet exist.

Build the next real, verifiable product outcome.

The final product direction is:

ONE COHESIVE REACT NATIVE APPLICATION.
ONE SEPARATE MARKETING POWERHOUSE.
ONE USER-OWNED FINANCIAL SOURCE OF TRUTH.
FREE-TIER-FIRST INFRASTRUCTURE.
ONE CONSISTENT BRAND DESIGN SYSTEM.
ONE LEAN GSD DEVELOPMENT WORKFLOW.

SUCCESS MEANS WORKING SOFTWARE, NOT MORE DOCUMENTATION.

BEGIN WITH GSD ADOPTION.
THEN EXECUTE M1.
VERIFY BEFORE PROCEEDING.
