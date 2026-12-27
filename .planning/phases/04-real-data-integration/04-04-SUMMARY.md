---
requirements-completed: [DATA-06]
---

# Localhost Sheet creation safety

The isolated smoke server uses exclusive filesystem claims before calling Google to create a Sheet. Claims are scoped to the authenticated subject and normalized title. Failure before create releases the claim. Once create may have started, a failed create or failed setup leaves an unconfirmed claim and the wizard tells the user to check Google Sheets before trying again. A completed claim replays only when the requested template and connected workbook still match. Claims are temporary across runner invocations; this is not deployed or cross-run idempotency.

- Sheet route tests: 9/9. Checked concurrent exclusion, ambiguous response with no visible title, owner separation, successful replay, changed workspace/template rejection, retry before a provider create, and the original route without the local guard.
- Root tests: 143/143. Expo tests: 23/23. Both typechecks, Next build (106/106 static pages), Expo Web export, plan structure, shell and Maestro syntax and whitespace passed. Host test/build commands blocked non-loopback access and the Next build used a temporary copy without dotenv.
- Chromium with mock API verified explicit creation, name collision recovery, reload and the new uncertain-result UI. Android Chrome Maestro verified a named connected fixture before and after reopening the route, exit 0. Earlier proposed Maestro click automation did not reliably advance the browser wizard and was removed; the live flow requires the explicit human Create sheet action and automates the verification rather than risking repeated clicks.
- The runner served the current export in a private localhost rehearsal with synthetic client input, shell-tool stubs and no external navigation. The export itself passed separately. The live variant uses `bash scripts/oauth-smoke-local.sh --create-sheet`, the same test account and one generated name. No live Sheet creation, Drive operation or database migration was performed by the agent. Native and iOS are not covered by Android Chrome.
