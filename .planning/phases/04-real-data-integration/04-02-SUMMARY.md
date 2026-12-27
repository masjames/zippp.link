---
requirements-completed: [DATA-03]
---

# Live localhost Web OAuth sign-in

The owner confirmed on 2026-11-23 that the private runner printed `Maestro passed: ZIPPP reported a signed-in localhost session` after manual Google consent. The run used the approved existing `zippp link` Web client and the localhost callback. This is owner-reported live evidence; no credential, callback URL, session response, or live browser artifact was collected by the agent.

## Verification

- Agent rehearsal: the isolated Next launcher with synthetic input booted, returned signed-out JSON, and generated the expected Google redirect with `http://localhost:3000/api/auth/callback` without following it. Hidden input and cleanup passed. On Android, Maestro accepted synthetic signed-in JSON and rejected signed-out JSON over loopback.
- Owner-assisted live check: `bash scripts/oauth-smoke-local.sh` completed and reported a signed-in localhost browser session. The Maestro assertion rejects synthetic preview auth. This verifies the Web session only, not native sign-in or access to Sheets or Drive.
- Afterward, port 3000 had no listener and ADB showed only the preceding `tcp:4318` reverse rule. Shell syntax, Maestro flow syntax, GSD plan structure, and Git whitespace checks passed.

## Next gate

The approved live scope was Google sign-in only. Before a live Sheets or Drive operation, confirm the scope and use an owner-designated disposable test resource. No Google calls were made by the agent, and no production changes were made.
