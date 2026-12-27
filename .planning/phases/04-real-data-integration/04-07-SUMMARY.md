---
requirements-completed: [DATA-09]
---

# Reopen the existing My spending workbook without another create

The authenticated Web connect route recognizes the full Personal expense header signature when no matching connection is stored, instead of falling back to inventory for that workbook. If a saved tab and header layout still match, reconnecting preserves the existing map and settings; it only updates the local title if the workbook was renamed. Unknown workbook layouts retain the prior fallback. Existing-sheet connection reads Google metadata/headers and only persists ZIPPP connection metadata. It does not create a workbook or write cells.

`bash scripts/oauth-smoke-local.sh --reopen-sheet` exposes the existing setup route on a private localhost server and rejects create requests before provider calls. It checks the exact generated title and the My spending template. Reopening in a new temporary server verifies reconnection, not persistence from the original live session whose scratch state was removed.

- Sheet route checks: 13/13, including exact-header discovery, mapping/tab preservation, unmatched layout and no-create mode. No provider calls; Google and workspace persistence were mocked.
- Runner rehearsal: localhost served the actual Brand v3 export, used the supplied exact test title, gated Maestro on private session/connected-screen steps, did not pass credentials to the stubbed tools, and cleaned up. No redirect was followed to Google.
- `CI=1 npm test` 147/147; root typecheck, isolated Next build (106/106 static pages), shell syntax and whitespace passed. The preceding 04-06 Expo gate passed 23/23 and both viewports; no Expo product code changed in 04-07.

Still open: a live existing-workbook reconnect, native Expo auth/create, and durable provider-side retry and full connected finance verification. Live Web creation was already observed by the owner; do not create a second workbook.
