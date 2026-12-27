# ZIPPP

Calm personal finance companion. Separate marketing website at zippp.link.

## Current truth
- GSD is the primary workflow: discuss, plan, execute, verify, continue. One active milestone and one task at a time.
- Read `.planning/PROJECT.md`, `ROADMAP.md`, and `STATE.md`. Current owner decisions outrank historical Software Factory plans. Consult `spec/themes/03-zippp-software-factory/zippp-context-for-claude.md` for existing API/billing contracts, not obsolete execution priorities.
- Expo + React Native + Tamagui is the app. Standalone Kotlin was removed by owner direction. Preserve `apps/expo-compat/android/`, the required Expo native host.
- Current milestone is tracked in .planning/STATE.md. The local finance workflow uses synthetic test users and deterministic mock extraction. No production calls, real Google writes/uploads, or paid extraction in this workflow.
- User Google Sheets is the eventual canonical accepted financial ledger; user Drive owns receipt files. ZIPPP financial cache is disposable and user/Space-scoped. Local fixtures are development-only.
- Preserve the legitimate server credit/billing ledger and existing Web-only checkout. Never add native billing or enable Production mobile.

## Implementation rules
- Protect all existing dirty work. Never auto-stage, commit, push, reset, clean, or delete user work. GSD task/summary commit and ship instructions are overridden by this rule. `planning.commit_docs=false` alone does not disable every Git operation.
- Use installed GSD skills with sequential inline execution when supported. No automatic worktrees, branching, tags, or agent proliferation. Record verification in summaries instead of inventing commit evidence.
- Context ceiling: at 70% of its model window, every ZIPPP pane must save a short on-disk handoff and compact before taking more work. Check before each dispatch and at safe checkpoints; do not interrupt an in-flight financial action. If compaction is unavailable or leaves context at 70% or more, start a new session in the same pane from the handoff. Preserve the previous session and never repeat an uncertain write. Recheck the context meter or compaction receipt before resuming.
- Constitutional rule ([charter](.planning/CHARTER.md)): no avoidable idle time for any implementer, including Expo, API, QA and the Factory specialist. By owner direction, every implementer uses GPT-6 Luna at medium thinking; the coordinator stays on GPT-6.2 Sol at high. Before dispatch, identify the next useful authorized handoff for each lane; on completion or a dependency, dispatch it promptly without waiting for an owner status check. Keep independent work parallel and one writer per file. On resume, approval, or handoff, check every implementer pane before replying: record its current task or named prerequisite and next task in `.planning/STATE.md`, and dispatch available work immediately. Re-read this queue after compaction or session changes; use the checker to notice handoffs, not as a substitute for dispatch. If no safe authorized work remains, record the exact blocker or owner decision in the dashboard instead of opening another card, bypassing approval, or inventing busywork.
- Laptop-close shutdown: when the owner says they are closing the laptop, pause watcher triggers first, settle or safely interrupt local implementers, record verification and resume points, then gracefully stop confirmed ZIPPP-owned background services (including Node, emulators, Docker containers, and helper processes where present). Verify shutdown and leave unrelated or unverified workloads alone. Preserve panes, databases, caches, and dirty work; no cleanup, destructive signals, or automatic restart.
- Keep the local Factory dashboard (`http://127.0.0.1:4177/`) current. On each card transition, blocker, lane handoff, or verification result, update `.planning/STATE.md` and the card’s evidence as appropriate, then confirm `/api/snapshot` reflects the change. Keep planning status distinct from live pane activity and verified results.
- Every user-visible string lives in `spec/wording.txt`; regenerate Expo copy. No hype or em dashes in product copy.
- Never read, print, or commit `.env`, secrets, tokens, or keys. No client-visible secrets.
- Enforce authorization, user/Space isolation, credit/entitlement checks and admin checks on the server. Admin returns 404 otherwise. Idempotent grants and atomic spending remain mandatory.
- Review before acceptance. Unknown receipt fields stay empty. Never silently accept extraction or fabricate financial facts.
- Reuse existing contracts. Billing constants stay in `src/lib/billing/config.ts`; Sheet styling in `sheet-style.ts`. Update contract references when behavior changes.
- After each implementation, run relevant tests, build, and typecheck. Record exact evidence and unresolved gaps. Compilation, mock success, device proof, authenticated integration, and production readiness are distinct.

- Before using UI SDK, follow the ui-sdk skill if installed and read `apps/expo-compat/node_modules/@ui-sdk/react/docs/llms.txt` and the shipped component page. For custom primitives read the relevant headings in `core.md` and `rendering.md` in that directory. Keep React DOM behavior in web platform files.

## Commands
- Web/backend: `npm run dev`, `npm run build`, `npx tsc --noEmit`, `npm test`.
- Expo: `npm run android:preview --prefix apps/expo-compat`, `npm run typecheck --prefix apps/expo-compat`, `npm test --prefix apps/expo-compat`, `npm run export:web --prefix apps/expo-compat`.
- GSD setup: `node scripts/setup-gsd.mjs` for pi, or `node scripts/setup-gsd.mjs --codex` for Codex. pi is the executor, model `openai-codex/gpt-6.2-sol` at thinking `high`, pinned in `.pi/settings.json`. The charter lives in `.planning/CHARTER.md`.
