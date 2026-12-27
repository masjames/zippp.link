# ZIPPP

## What This Is
ZIPPP helps ordinary people understand everyday money without the work of budgeting. The app is a calm private workspace; the landing is a separate acquisition and marketing product.

## Core Value
Answer: Where do I stand? What's coming? What useful action can I take next?

## Current milestone: v9 Fast v1.1 and free observability (local first)

The owner accepted bounded [v8 Expo v1.1 verification](phases/08-prototype-v1-1/08-05-SUMMARY.md) and started [09-01 local Android performance profiling](phases/09-fast-v1-1-and-observability/09-01-PLAN.md). Three existing Luna contributors may parallelize independent tasks within the active card, with one writer per file. [07-04](phases/07-release-hardening/07-04-VERIFICATION.md) remains a connected-write no-go. Keep the shared Expo app, Next.js ledger and user-owned Sheets/Drive contracts. No real provider writes, Preview/production changes, public rollout, paid tooling, or production mobile enablement is authorized. See [Phase 09 context](phases/09-fast-v1-1-and-observability/09-CONTEXT.md).

## Constraints
- Expo + React Native + Tamagui; Brand v3 JSON is the color authority. Preserve logo and semantic/legacy token compatibility. Start with light theme.
- Next.js backend contracts are reused where applicable. No new backend framework or broad provider migration without evidence.
- Canonical accepted financial records belong in user Sheets; receipt files in user Drive. Provider databases hold minimal operational metadata, not an authoritative financial ledger. User/Space-scoped cache has TTL, invalidation, freshness and safe failure behavior.
- M1 uses synthetic, persistent LOCAL fixtures only. No production, Google, paid AI/OCR, billing or notification-provider calls. Mock extraction must be labeled and reviewed.
- Production mobile stays disabled. Server billing/credits remain authoritative and Web-only. No pricing invention.
- Free-tier-first, with official commercial eligibility/quota/billing verification before infrastructure selection; never promise unlimited free capacity.
- Preserve dirty worktree and history. No staging, automatic commits, pushes, tags, destructive cleanup or deployment.
- All product copy comes from spec/wording.txt. Verify tests/builds and observed behavior separately.

## Key Decisions and Reconciliation
| Source | Current disposition |
|---|---|
| Owner charter, 2026-11-20 | Current authority; GSD replaces competing execution roadmaps. |
| DIR-001 / DEC-001 | Keep personal-finance focus and Space/mate terminology; calm companion replaces OS-heavy presentation. |
| DEC-002 / DEC-006 | Preserve existing Web-only billing, server entitlements, atomic/idempotent credits. Subscription roadmap does not authorize a billing rewrite now. |
| DEC-003 | Keep authentication, device revoke and product parity requirements; Expo replaces standalone Kotlin. |
| DEC-004 | Keep opt-in on-device notification prompts, no raw dumps, no silent acceptance, no Accessibility-service scraping; native implementation deferred to M5. |
| DEC-005 / ROAD-001 | Preserve feature/history knowledge; former Kotlin Phase 4 execution sequence is superseded. |
| Existing API/security/release contracts | Retain review/correction, duplicate prevention, auth and Space isolation, Google ownership, offline/EXIF requirements. Device, auth and release gates remain unpassed unless observed. |
| Old Sheet-as-landing-surface wording | Superseded: user Sheets remains canonical, not a future ZIPPP-owned financial ledger. |
| Existing demo and parity evidence | Reuse; a rendered screen does not prove backend or screenshot parity. |

## Existing Evidence and Context
- Branch v2, HEAD 0ad687f, dirty worktree inspected 2026-11-20. Root android deletions are owner-authorized; Expo native host exists.
- `apps/expo-compat/app/demo.tsx` opens the shared Expo UI. It can run as an in-memory preview, a persistent local fixture, or a connected app. [M4 audit](v4-MILESTONE-AUDIT.md) proves the personal Sheets/Drive path on Web and the Android development client with a dedicated test account, not a release build.
- Next API under src/app/api, auth under src/lib/auth, Google adapter under src/lib/google. Existing dummy-preview auth deliberately denies financial APIs; do not weaken it.
- Context reference: spec/themes/03-zippp-software-factory/zippp-context-for-claude.md. Historical status: DEV-PHASE-STATUS-2026-11-20.md.
- Brand assets: /Users/mm/Downloads/brand-color-tokens-v3.json and zippp-brand-handbook-v3.html. UI references: ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html, Expo design/SCREEN-PARITY.md and Pen boards.
- Vercel Labs UI SDK is a bounded web behavior experiment, not AI SDK or a native design-system replacement. Official source https://ui-sdk.dev/docs. It must not block M1.

## GSD Runtime
GSD Core 1.22.0 (core profile) is installed locally for both `.codex/` and `.pi/`. pi is the active executor with `openai-codex/gpt-6.2-sol` at thinking `high`, pinned in `.pi/settings.json`. The Astra/ultra routing note is historical. GSD uses isolated Node 24 without changing app dependencies.

Use installed skills and `.planning` artifacts sequentially and inline. No subagents, independent-agent verification, auto-commits or ship commands. Planning commits, worktrees, parallel execution and tags stay disabled. The owner charter is in `.planning/CHARTER.md`.
