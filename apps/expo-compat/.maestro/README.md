# Local Android UI tests

Use the [Maestro CLI](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli) with Java 17 or 21. Start the Expo development client with the local fixture API and leave the app open on the Android emulator. For the regular Activity and statement flows, finish setup first if the workspace opens on Welcome. The flows wait for the local test banner in the foreground, keeping Expo on the loaded Metro session.

From the repository root, with `adb` and `maestro` on your path, generate a new synthetic file for each run. Each run adds one synthetic expense to the selected fixture workspace.

```sh
fixture_dir="$(mktemp -d)"
fixture_title="Maestro synthetic bank fee $(date +%s)"
fixture_name="zippp-statement-$(date +%s).csv"
printf 'date,description,amount\n%s,%s,-1100\n%s,%s,-1100\n' \
  "$(date +%F)" "$fixture_title" "$(date +%F)" "$fixture_title" \
  > "$fixture_dir/$fixture_name"
adb -s emulator-5554 push "$fixture_dir/$fixture_name" "/sdcard/Download/$fixture_name"
MAESTRO_CLI_NO_ANALYTICS=true MAESTRO_DISABLE_UPDATE_CHECK=true \
  maestro --device emulator-5554 test \
  -e STATEMENT_FILE="$fixture_name" -e STATEMENT_TITLE="$fixture_title" \
  apps/expo-compat/.maestro/statement-import.android.yaml
```

The flow selects the statement in Android's document picker, checks the duplicate warning, confirms one row and checks that it appears in Activity. Use `npm run test:local-api` for authorization, isolation, replay and balance checks.

Run `maestro --device emulator-5554 test apps/expo-compat/.maestro/activity-empty.android.yaml` for the read-only Activity search and tab navigation check.

Run `maestro --device emulator-5554 test apps/expo-compat/.maestro/network/spending-drilldown.android.yaml` to open a recorded expense from Spending details. Use a synthetic workspace with the supplied Rp42,000 Lunch entry in the current week.

Run `maestro --device emulator-5554 test apps/expo-compat/.maestro/network/payment-edit.android.yaml` on a fresh English synthetic workspace that has completed onboarding. The flow changes the seeded Internet bill from Rp280,000 to Rp320,000, checks the new upcoming total, and searches Activity for a payment record. Use an isolated fixture on each run.

## v1.1 Today, Money, and Cash flow

Start a disposable, pre-seeded local HTTP fixture from the repository root. It requires port 4318 to be free and deletes only its own temporary SQLite database when stopped.

```sh
node --experimental-transform-types --loader ./scripts/ts-loader.mjs \
  apps/expo-compat/e2e/v11-local-fixture.mjs --serve
```

Launch the current debug dev client with the local Expo bundle, using the emulator and reverse ports described below. Confirm the app is on Today before running `network/v11-money-forecast.android.yaml`. If the installed debug app reports a missing Expo native module, rebuild it from the current native host before retrying Maestro. Running the fixture command without `--serve` verifies synthetic balances, persisted revision, and fresh session after service restart on OS-assigned loopback ports.

The v1.1 Playwright runner uses a separate fixture it owns. To keep it isolated from Android, start Expo Web with `EXPO_PUBLIC_ZIPPP_LOCAL_API=1 EXPO_PUBLIC_ZIPPP_LOCAL_API_PORT=4328`, then run `ZIPPP_V11_API_PORT=4328 node --experimental-transform-types --loader ./scripts/ts-loader.mjs apps/expo-compat/e2e/local-finance-v11.web.mjs`. This port override is available only to the development fixture client and does not change connected `/api/ledger`.

## Recovering from a lost connection

Run the fixture proxy from the repository root. Each process starts with a new in-memory ledger for the two synthetic test users.

```sh
node --experimental-transform-types --loader ./scripts/ts-loader.mjs \
  apps/expo-compat/.maestro/network/fixture-proxy.mjs
```

In a second shell, with the local Expo Metro session listening on 8081, temporarily point the emulator at that proxy and cold launch the Expo development client.

```sh
(
  set -e
  trap 'adb -s emulator-5554 reverse tcp:4318 tcp:4318' EXIT
  adb -s emulator-5554 reverse tcp:4318 tcp:45318
  adb -s emulator-5554 shell am force-stop com.anonymous.zipppexpocompat
  adb -s emulator-5554 shell am start -a android.intent.action.VIEW \
    -d 'zippp-expo-compat://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081' \
    com.anonymous.zipppexpocompat
  MAESTRO_CLI_NO_ANALYTICS=true MAESTRO_DISABLE_UPDATE_CHECK=true \
    maestro --device emulator-5554 test \
    apps/expo-compat/.maestro/network/workspace-recovery.android.yaml
)
```

Allow the Expo dev client to reach the unavailable workspace screen before
interacting with it. Do not resend the launch intent while the test is running.
If Maestro on macOS cannot see an emulator listed by `adb devices`, try running
it with `JAVA_TOOL_OPTIONS=-Djava.net.preferIPv4Stack=true` to reach IPv4 ADB.

The flow checks an unavailable workspace, a stale snapshot retained on Activity, and an expense whose response was lost after the server saved it. It starts with sample accounts on both fresh workspaces. The proxy verifies that retries used the original operation key and returned the same revision, balance, and single expense. Stop the proxy after the run. Refresh local data in the app to return to the usual synthetic workspace.

## Live one-UI check (owner-assisted)

Separate from the synthetic flows. It uses the dedicated Google test account, a
localhost server and the emulator; never production or real financial data.
The old Web wizard, native pairing and native account modes were removed with
their screens (2026-11-23). Their last runner copy is kept outside the repo.

Run from the repository root:

    bash scripts/oauth-smoke-local.sh --live-ledger [--client-json PATH]

Without `--client-json`, type the `zippp link` client ID and secret at hidden
prompts in a private terminal. With it, the runner reads the Google client JSON
itself (it must live outside the repository) and never prints the values, so the
assistant can start it. The runner exports Expo Web with
`EXPO_PUBLIC_ZIPPP_CONNECTED=1`, starts an isolated Next server on port 3000 with
`ZIPPP_CONNECTED_LEDGER=1` and native loopback auth, adds `adb reverse` for 3000
and 4320 (refusing to replace existing rules), and opens Google sign-in in
emulator Chrome. It holds for up to one hour, then removes the server, mappings
and scratch data. If the server stops on its own it writes its exit code and log
tail to `$TMPDIR/zippp-live-server-exit.log`.

Emulator notes: Google needs internet, so do not start the emulator with
`restrict=on` network options for this run. Chrome draws black with `-gpu host`
on this Mac; use `-gpu swiftshader_indirect`. Native sign-in tickets expire after
10 minutes; consent in the tab the app opened, or the callback correctly
answers `invalid_state`. Metro started with `CI=1` does not watch files; restart
it after edits.

The owner chooses the account and consents; the assistant drives the rest.
Share only pass/fail results, never credentials, cookies or callback URLs.

## Connected one UI (synthetic)

Start `node --experimental-transform-types --loader ./scripts/ts-loader.mjs
apps/expo-compat/.maestro/network/connected-ledger-fixture.mjs` (synthetic auth
plus the real reducer on port 4320), Metro with `EXPO_PUBLIC_ZIPPP_CONNECTED=1`,
and `adb reverse` for 8081, 4320 and 3000→4320. Then run
`network/connected-one-ui.android.yaml` with Maestro. No Google calls.

## Photo retry (synthetic)

Start the fixture with `FAIL_RECEIPT_PHOTO_ONCE=1 AUTO_APPROVE=1`, push a JPEG to
`/sdcard/Pictures` and media-scan it, then run `network/photo-retry.android.yaml`. The first photo
receipt is refused; picking the same photo again must reuse the upload (`/results`: `uploads: 1`).

Emulator recipe on this 4-core Mac: `-qemu -smp 3` (the emulator otherwise forces 1 vCPU),
`-gpu host` for synthetic runs (Chrome may draw black; Maestro still reads it, and
`AUTO_APPROVE=1` avoids Chrome), `-gpu swiftshader_indirect` plus open network for live Google.
After a read-only boot wait for guest load below 4, disable `com.google.android.as` and Messages,
and AOT-compile the app (`cmd package compile -m speed -f com.anonymous.zipppexpocompat`).
The first launch after a Metro restart can freeze while loading; launch again. Start Metro and
fixtures detached so stopping a command does not take them down.

## M5 device pass (synthetic)

Fixture with `AUTO_APPROVE=1`, statement CSV in `/sdcard/Download`, app already launched. Run in order:
`m5-setup`, `m5-reminders` (Android prompt: Allow; then `adb shell dumpsys alarm | grep zipppexpocompat`),
`m5-space`, `m5-statement` (`-e STATEMENT_FILE=... -e STATEMENT_TITLE=...`), then revoke the camera with
`pm revoke ... CAMERA` and `pm set-permission-flags ... CAMERA user-fixed`, relaunch the app (revoking
kills it) and run `m5-camera`.

## First-run setup

Start a fresh fixture proxy process. Before running the emulator commands above, put the proxy online with `curl -fsS -X POST http://127.0.0.1:45318/__fixture/online`. Pass `apps/expo-compat/.maestro/network/onboarding.android.yaml` to Maestro. The flow opens Welcome, verifies account details before setup can finish, adds a test cash account, and confirms that it appears only in test user A's workspace. User B starts with the supplied sample accounts. The flow also checks that a completed workspace opens on Home and that Settings can reopen Welcome.
