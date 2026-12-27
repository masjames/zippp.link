---
description: Run the next GSD slice for ZIPPP (plan, execute, verify, summarize, stop)
argument-hint: "[plan id]"
---
Read AGENTS.md rules (already loaded), then `.planning/STATE.md`, `.planning/ROADMAP.md`, and `.planning/REQUIREMENTS.md`. Use `.planning/CHARTER.md` only for product intent you need.
Target: ${1:-the next unchecked plan in ROADMAP.md}.
If that plan has no PLAN.md, write one first with the existing frontmatter format, the smallest verifiable slice, and explicit acceptance checks.
Execute it inline. No git writes, no secrets, no production or Google calls, no subagents.
Verify: targeted tests first, then `npm test`, `npx tsc --noEmit`, `npm run build`, `npm run typecheck --prefix apps/expo-compat`, `npm test --prefix apps/expo-compat`, `npm run export:web --prefix apps/expo-compat`, `git diff --check`, plus a Maestro or HTTP check when behavior is user-visible.
Write `<plan>-SUMMARY.md` in the 03-09 style with exact evidence. Tick REQUIREMENTS, ROADMAP and STATE only for what was observed.
Report IMPLEMENTED / VERIFIED / BLOCKED / NEXT, then stop.
