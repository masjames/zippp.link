# Phase 09: Fast v1.1 and free observability

**Status:** 09-01 local preflight started by owner request; independent tasks in the three existing Luna panes may run in parallel. One card at a time and no bypass of later checkpoints. This is not physical-device, Preview, provider, public status page, or spending approval. Keep 07-04 paused at its [local no-go](../07-release-hardening/07-04-VERIFICATION.md) and keep the 08 watcher paused. [08-05](../08-prototype-v1-1/08-05-SUMMARY.md) stays closed for its accepted local scope.

## Product choices to carry forward

| Topic | Plan boundary |
|---|---|
| Responsiveness | Set budgets after a reproducible baseline, not from the debug emulator alone. Measure startup, tap feedback, scroll, PSS and confirmed save latency separately. No comparative marketing claim without comparative evidence. |
| Visual parity | `apps/expo-compat/design/ZIPPP-Prototype-v1.1.html` is the design reference; preserve it and the Expo native host. Start with a read-only Transaction Details view and the eligible date-only action. Keep broader edits and Undo contracts intact; whether/how to expose a separate Edit details action is an owner checkpoint. Audit other retained screens before choosing a restyle tranche. |
| Data and refresh | User Sheets owns accepted ledger data; user Drive owns photos. App RAM holds the last confirmed view, not a persistent snapshot in localStorage. Keep the versioned disposable server cache; no SQL cache or push sync in this phase. Prefer a debounced foreground refresh and a clear last-checked status. |
| Writes and retries | Existing `07-04` owns distributed writer safety, account/workbook-bound pending intent and unlink invalidation. Use [the engineering data-flow diagram](../../../spec/diagrams/connected-writer/zippp-data-flow.html) for the proposed guard; it is not implemented or proven. Same request ID on replay; never blindly retry or unlock when a write could still land. Existing connected date, rename and Cash-adjustment gates stay closed. |
| Sheet guidance | Propose a separate Start here tab and warning-only managed-tab protections, not a lock on the owner. Use ZIPPP for changes; use a copy to experiment. Direct edits bypass the app guard; restore can roll back newer legitimate entries. Disconnect preserves Sheet/Drive, and account deletion is separate. No blanket retrofit. |
| Observability | Private, scrubbed signals first. Sentry Developer, UptimeRobot Free, existing Google API Dashboard and Upstash dashboard. No paid plan, trial that requires payment, card to unlock features, session replay, real user payloads, or separate hosting migration. Vercel Hobby is not commercial approval. |

## Execution and proof

- One selected card at a time; only the three existing Luna panes implement. Run independent tasks in parallel, with one writer per file. Expo owns the scratch app/build, API owns the deterministic seed input and server contracts, and QA exclusively owns the fixture runtime, device and measurement. Sol coordinates, maintains planning and reconciles receipts. No GSD subagents, automatic Git writes, worktrees, or watcher changes.
- All implementation uses synthetic local HTTP/SQLite or deterministic provider stand-ins until a distinct approval. No real Google writes/uploads, paid OCR, purchases, provider settings changes, deployment, live smoke, distribution, native billing, or cleanup. Inspect no secrets, `.env`, keys, or credentials. Preserve every dirty/untracked file.
- 09-01 and other local work can be selected later without claiming 07-04 is passed. For connected writes, provider change, or live monitoring, honor the relevant 07-04 safety/Preview and 07-05 physical/distribution gates. Any automated committed write, provider account binding, use of a physical device, or public status publication needs the owner-approved scope in its card.
- Text shown in app or created workbook belongs in `spec/wording.txt`; regenerate affected copy. Update contract references when behavior changes. Use the installed UI SDK guidance and shipped docs before changing those components; keep React DOM-only behavior in web files.
- Record exact commands, source/build provenance, evidence and unresolved limits in each summary. Test/build/typecheck only relevant touched surfaces, in scratch without dotenv or network by default; report failures honestly. Local compile, directionally matched screens, emulator performance, physical results and live service proof are distinct.

## Start here

- [09-01 performance baseline](09-01-PLAN.md) is the recommended first local card when the owner selects it.
- [09-08 owner monitoring setup checklist](09-08-SETUP-CHECKLIST.md) can be read now. Account-only preparation is separate from enabling telemetry, monitoring endpoints, or publishing anything.
- [Research and verified free limits](09-RESEARCH.md).
