---
requirements-completed: [DATA-04]
---

# Expo Web Sheet creation, synthetic verification

Hardened the existing `/api/sheets/connect` route against non-object JSON and removed raw exceptions from unexpected failure logs. No app copy, OAuth client, mobile gate, payment, or deployment changes.

- Next route test: 6/6. Authenticated requests create and persist a workbook under the verified user; an untrusted identity is ignored. Signed-out, missing identity, malformed bodies, and empty names cause no provider calls. Find never creates. A sequential retry after its title becomes visible returns duplicate without creating again. Unexpected provider errors are redacted. Provider and workspace store were stubbed.
- Exported `/rn/sheet`, Chromium at 390×844: only final confirmation submitted create; duplicate name returned to the form; the next submission connected the fixture workbook and reload reopened it without submitting another create. Mock API, no browser page errors. Reproduce with `node apps/expo-compat/design/parity/check-sheet-setup.cjs <expo-export-directory>`.
- `CI=1 npm test`: 140/140; Expo tests: 23/23. Both typechecks, Next build (106/106 static pages), Expo Web export, GSD plan structure and Git whitespace checks passed. Build ran in a source-only copy without dotenv; no Google, Drive, or production calls. Only the earlier owner-run sign-in is live evidence.

Still open: actual provider ownership and live workbook creation, concurrent/ambiguous retry safety, native auth and creation, iOS device evidence, and the broader feature verification. Title lookup alone cannot prove provider idempotency. The native Sheet setup screen still takes the signed-out branch. Do not enable production mobile or treat the browser check as native proof.
