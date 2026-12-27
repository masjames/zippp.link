# pi handoff 01: adopt pi as the GSD runtime, then close plan 03-10

You are continuing ZIPPP development that was previously run by Codex CLI. You now replace Codex as the executor. Runtime: pi, model `openai-codex/gpt-6.2-sol`, thinking `high`. This replaces the earlier "GPT-6 Astra / ultra" routing everywhere it appears.

Work sequentially and inline. One task at a time. Do not spawn subagents.

## Read first (only these, do not scan the whole repo)

1. `AGENTS.md` (binding rules, already in your context)
2. `.planning/PROJECT.md`, `.planning/ROADMAP.md`, `.planning/STATE.md`, `.planning/REQUIREMENTS.md`, `.planning/config.json`
3. `.planning/phases/03-application-workflows/03-10-PLAN.md`
4. `.planning/phases/03-application-workflows/03-09-SUMMARY.md` (summary format to copy)
5. `apps/expo-compat/.maestro/README.md` and `apps/expo-compat/.maestro/network/payment-edit.android.yaml`

## Hard rules (in addition to AGENTS.md)

- NO git writes of any kind: no add, commit, stash, reset, checkout, clean, restore, push, tag, branch. Read-only git (`status`, `diff`, `log`, `diff --check`) is fine.
- Never read or print `.env`, `.env.local`, `~/.pi/agent/auth.json`, or any token or key.
- Do not touch `.codex/` (the existing Codex GSD install stays as is), the deleted root `android/` files, or `apps/expo-compat/android/`.
- Do not delete, reset or overwrite `.data/local-finance/fixtures.sqlite`. Use a temporary fixture file for Maestro runs.
- No production calls, no real Google writes or uploads, no paid OCR or AI calls.
- Product copy only through `spec/wording.txt`, then regenerate. No em dashes in product copy.
- Stop when Part C is done. Do not start M3 audit or M4.

## Part A: adopt pi as the GSD runtime

A1. Copy the owner charter into the repo.
- Copy `/Users/mm/.codex/attachments/e5d60821-d74e-404a-9f14-60427a49fb1b/pasted-text-1.txt` byte for byte to `.planning/CHARTER.md`.
- Then add this block as the first lines of `.planning/CHARTER.md`, above the original text, and change nothing else:

  ```
  > Runtime override, 2026-11-22: the coding environment is now pi (pi-coding-agent) with
  > openai-codex/gpt-6.2-sol at thinking level high. References below to Codex CLI and
  > GPT-6 Astra describe the original setup and are superseded. Everything else stands.
  ```

A2. Install GSD for pi.
- First confirm the flag exists: `npm exec --yes --package=node@24.22.2 --package=@opengsd/gsd-core@1.22.0 -- gsd-core --help`. Look for `--pi`. If it is absent, stop Part A2 and report.
- Record `find .pi -maxdepth 3 | sort` before installing.
- Install: `npm exec --yes --package=node@24.22.2 --package=@opengsd/gsd-core@1.22.0 -- gsd-core --pi --local --profile=core --no-legacy-cleanup`.
- Record `find .pi -maxdepth 3 | sort` after. Confirm the existing `.pi/skills/paddle-*` skills and `.pi/settings.json` are untouched (if the installer changed `.pi/settings.json`, keep its additions but make sure `defaultProvider`, `defaultModel` and `defaultThinkingLevel` still read `openai-codex`, `gpt-6.2-sol`, `high`).
- Confirm `git status --short .codex` shows no new change caused by this install.

A3. Update GSD config for pi in `.planning/config.json`:
- `"runtime": "pi"`.
- In `model_policy`, add a `runtime_tiers.pi` entry where opus, sonnet and haiku all map to `{ "model": "gpt-6.2-sol", "reasoning_effort": "high" }`. Change `provider` only if the GSD schema requires it. Keep the existing `codex` entry for history.
- `model_overrides`: every agent to `gpt-6.2-sol`.
- `effort.default` and every `effort.agent_overrides` value to `high`.
- Keep `planning.commit_docs=false`, parallelization off, worktrees off, `auto_advance` false, `branching_strategy` none, `create_tag` false.
- Validate with whatever real config validation `node .codex/gsd-core/bin/gsd-tools.cjs` (or the newly installed pi copy) offers. Check its help output; do not invent commands.

A4. Update `scripts/setup-gsd.mjs` so it detects an existing pi install as well as the Codex one, and installs with `--pi` when the pi install is missing. Leave the Codex branch working. Keep it small.

A5. Update docs, keeping each concise:
- `AGENTS.md`: replace the "Model routing targets GPT-6 Astra..." sentence with: pi is the executor, model `openai-codex/gpt-6.2-sol` at thinking `high`, pinned in `.pi/settings.json`. The charter lives in `.planning/CHARTER.md`. Make the GSD setup command mention both runtimes. Change nothing else in AGENTS.md.
- `.planning/PROJECT.md` "GSD Runtime" section: rewrite for pi (GSD 1.22.0 installed for both `.codex/` and `.pi/`, pi is the active runtime, gpt-6.2-sol high, the Astra/ultra routing note is historical). Add `.planning/CHARTER.md` as the charter reference.
- `.planning/STATE.md` "Decisions and Limitations": replace the GPT-6 Astra line with the pi and gpt-6.2-sol high line.

A6. Create the pi prompt template `.pi/prompts/gsd-next.md` for future slices:
```markdown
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
```

## Part B: fix the broken local API test suite

`src/lib/local-finance/service.test.mjs` fails to compile: `const editKey` is declared twice (lines 183 and 249). As a result, `npm test` reports 121/122 and the whole local API suite (isolation, retries, ledger checks) never runs.

- Rename the second declaration (line 249) to `billEditKey` and update its uses on lines 250 and 299. Leave the first `editKey` (lines 183, 186, 195) alone.
- Run `npm run test:local-api`. Expected: 2/2 pass. Then run `npm test`. Expected: 122/122 pass.

## Part C: close plan 03-10 (APP-10)

The 03-10 implementation is already in the tree: `bill.edit` in `src/lib/local-finance/service.ts`, `editDemoBill` and `isDemoBillDate` in `apps/expo-compat/src/demo-api.ts`, the Payment details edit path in `apps/expo-compat/app/demo.tsx` (`openBill`, `saveBill`, `billEditOutdated`), copy keys `demo.upcomingTotal` and `demo.billChanged`, the Expo unit tests, and the Maestro flow. Do not rewrite this code. Fix it only if verification shows a real defect, and stay inside APP-10 scope.

C1. Gates, recording exact pass counts and exit codes:
`npm test`, `npx tsc --noEmit`, `npm run build`, `npm run typecheck --prefix apps/expo-compat`, `npm test --prefix apps/expo-compat`, `EXPO_NO_DOTENV=1 npm run export:web --prefix apps/expo-compat -- --output-dir /tmp/zippp-03-10-export` (check the script's real flags first), `git diff --check`.

C2. Maestro on the Android emulator:
- Check the device with `adb devices` (adb is at `/Users/mm/Library/Android/sdk/platform-tools/adb`, emulator `emulator-5554`, maestro at `~/.local/bin/maestro`). If no emulator is running, start the existing AVD the README and earlier summaries use. Do not create a new AVD.
- Start an isolated synthetic API in the background, with logs going to `/tmp`. Run `startLocalFinanceServer({ filename: <tmp dir>/fixtures.sqlite, port: 0 })` from `scripts/local-finance-server.mjs`, with `NODE_ENV=development ZIPPP_LOCAL_FINANCE=1` and CI and VERCEL unset, the same way `npm run local:api` loads the TS loader. Note its port, then `adb -s emulator-5554 reverse tcp:4318 tcp:<port>`.
- Make sure Metro is running for the Expo dev client with `EXPO_PUBLIC_ZIPPP_LOCAL_API=1` (see `npm run android:preview --prefix apps/expo-compat` and the README). Reuse a running Metro on 8081 if it is already up with the local API flag.
- The flow needs a fresh English test-a workspace that has completed onboarding. Complete onboarding for test-a over HTTP against the temp API (`POST /api/local-finance/session` with `{"identity":"test-a"}`, then `POST /api/local-finance` with an Idempotency-Key and `{"type":"onboarding.complete"}`), then cold-launch the dev client as the README shows.
- Run: `MAESTRO_CLI_NO_ANALYTICS=true MAESTRO_DISABLE_UPDATE_CHECK=true maestro --device emulator-5554 test --test-output-dir /tmp/zippp-03-10-maestro apps/expo-compat/.maestro/network/payment-edit.android.yaml` (check maestro's real flag names).
- If it fails, read the Maestro log and a screenshot or UI dump. Fix flow timing or selectors only if the app behavior is correct. Fix the app only for a real APP-10 defect. Retry at most 3 times, then report as BLOCKED with evidence.
- Over HTTP against the same temp API, also confirm after the run: the Internet bill amount is 320000, its version is 1, the transaction count and account balances are unchanged from before the edit, and no transaction titled Internet exists.
- Copy the two Maestro screenshots (`scheduled-payment-edit`, `scheduled-payment-upcoming`) into `.planning/phases/03-application-workflows/evidence/`.
- Cleanup: stop only the processes you started (by recorded PID), restore `adb -s emulator-5554 reverse tcp:4318 tcp:4318`, and leave the emulator running.

C3. Record:
- Write `.planning/phases/03-application-workflows/03-10-SUMMARY.md` in the 03-09 style: what changed, verification with exact numbers, and any open gaps. Note the test-suite repair from Part B as a verification fix.
- Tick APP-10 in `.planning/REQUIREMENTS.md` and 03-10 in `.planning/ROADMAP.md` only if C1 and C2 both passed. Tick the Phase 3 checkbox only if every 03-xx plan is checked.
- `.planning/STATE.md`: update the progress block (completed_plans, percent), Current Position, Last activity, add the 03-10 evidence line, and set Next to "M3 milestone audit (GSD audit-milestone), then M4 discussion. M4 is blocked on Google Cloud Console access and OAuth registration."
- Confirm the product contract paragraph about editing upcoming payments in `spec/themes/03-zippp-software-factory/zippp-context-for-claude.md` still matches the observed behavior. Edit it only if it does not.

## Final report (short)

IMPLEMENTED, VERIFIED (exact commands and counts), BLOCKED, NEXT. Also list every file you created or changed, and the `.pi/` tree before and after the GSD install. Then stop and wait.
