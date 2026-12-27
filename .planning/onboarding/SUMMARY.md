# GSD adoption evidence

Verified 2026-11-21 against v2 / 0ad687f and the dirty worktree.

- No prior GSD installation found in project, ~/.codex or ~/.agents skill roots.
- Owner-provided upstream https://github.com/gsd-build/get-shit-done redirects development to https://github.com/open-gsd/gsd-core.
- Installed maintained npm package @opengsd/gsd-core 1.22.0 using its supported local Codex installer and core profile, with isolated Node 24.22.2. No app package dependency added. `node scripts/setup-gsd.mjs` now detects/preserves this install.
- Eight installed Codex skills plus workflow assets and agent TOMLs are present under .codex. Runtime assets are ignored; .codex/config.toml and a pinned setup script make the setup recoverable.
- GSD CLI plan-structure validation passed: two tasks, no errors/warnings. This proves artifact structure, not functional completion or independent review.
- Model resolver observed: gpt-6-astra, quality profile, effort max. Codex config requests ultra; this GSD release's effort vocabulary stops at max. Running-chat model unchanged; future session discovery/model selection requires runtime confirmation.
- Automatic task/summary commits and ship steps explicitly overridden by AGENTS.md. planning.commit_docs=false only suppresses GSD documentation commits, not arbitrary Git commands. No commit/stage/push/tag occurred. No worktree isolation or delegation used.
- Current DIR/DEC/ROAD decisions and release/security/data contracts reconciled in PROJECT.md. Historical context and status files retained with supersession notices. Only ROADMAP.md drives current execution.
- Existing root build and root/Expo typechecks passed after adoption. M1 implementation verification is recorded separately.

GSD Codex integration reference: https://github.com/open-gsd/gsd-core/blob/main/docs/how-to/install-on-your-runtime.md#codex

The user supplied discussion decisions and M1 acceptance criteria. The installed plan-phase Codex adapter's inline fallback is used with project no-commit overrides. No claim of automatic end-to-end GSD orchestration or independent subagent review.
