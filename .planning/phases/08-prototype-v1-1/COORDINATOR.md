# Local coordination handoff

Read `.planning/STATE.md` first on every coordinator wake. This handoff captures process and evidence anchors; it does not override current state or owner instructions.

## Ownership and scope

- Captain `w36:p1` (GPT Sol): review proof, maintain GSD, and dispatch real handoffs. Do not implement app code.
- Existing GPT-6 Luna panes only: Expo and canonical copy `w36:p6`; model/API and command tests `w36:pA`; browser/device QA `w36:p7`. One active card and one writer per file. Prep for a later card stays in scratch.
- Never stage/commit/reset/clean, archive/remove owner files, read secrets, call live finance providers, deploy, or distribute. A live release, connected new write, or removal is a separate gate. The owner can pause at any time.

## Current checkpoint: 08-04

08-01, 08-02, and 08-03 passed local Expo Web/HTTP verification; see their `SUMMARY.md` files. Latest wallet/date acceptance report: `/tmp/zippp-08-03-qa-result.md`. The pre-redesign Android forecast pass is not evidence for the current UI.

08-04 count → compare → confirm is active. The starting contract proposal is `/tmp/zippp-08-04-cash-prep.md`; final API contract, UI RED and ready evidence use `/tmp/zippp-08-04-{contract,ui-red,api-ready,ui-ready,qa-result}.md`. Review actual output before clearing gates. Safe scope: synthetic loopback HTTP/SQLite; neutral Cash adjustment outside transactions; do not enable connected writes. Require unchanged historical spending, exact forecast delta, no write on cancel/equal/stale, replay safety and restart read-back. Finish Web/regression checks before 08-05 consolidated local parity and Android QA. Prefer the already-compatible debug host with current Metro for JS-only changes rather than rebuilding by default.

## Wake behavior

The bounded local process in `/tmp/zippp-coordinator.YRb5q7/` polls active 08-03–08-05 receipts and pane events. See `wake.log`. It sends a fixed coordinator prompt, not a blind task or a deployment command. Check actual pane state and finished logs, not just a ready filename. Clear only recorded dependencies; directly send a verified failure and a retest handoff to the owning existing pane. Do not restart healthy work or duplicate a confirmed RED. Checkpoint and restart from disk after connection/suspend interruptions. If the user pauses or a real approval is needed, create `/tmp/zippp-coordinator.YRb5q7/PAUSE` and report the blocker. Do not treat a model-provider failure or machine suspension as a product assertion failure.
