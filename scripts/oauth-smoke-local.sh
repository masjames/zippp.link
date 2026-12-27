#!/usr/bin/env bash
# Owner-run live check of the one UI against the dedicated Google test account.
# Never sources the repository's dotenv files. OAuth values are typed privately and
# reach only the isolated server process. The previous modes targeted deleted screens;
# their last copy is kept outside the repository.
set +x
set -euo pipefail
if [[ ${1:-} != --isolated ]]; then
  script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
  exec env -i HOME="$HOME" PATH="$PATH" TMPDIR="${TMPDIR:-/tmp}" TERM="${TERM:-dumb}" \
    bash "$script_dir/oauth-smoke-local.sh" --isolated "$@"
fi
shift
client_json=
case "${1:-}" in
  --live-ledger) [[ ${2:-} == --client-json && -n ${3:-} ]] && client_json=$3 ;;
  *) printf 'Usage: bash scripts/oauth-smoke-local.sh --live-ledger [--client-json PATH]\n' >&2; exit 1 ;;
esac
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
if [[ -n $client_json ]]; then
  # The Google client file is parsed here and never printed. It must live outside the repository.
  client_json=$(cd -- "$(dirname -- "$client_json")" && pwd)/$(basename -- "$client_json")
  [[ -f $client_json ]] || { printf 'Client JSON not found.\n' >&2; exit 1; }
  case "$client_json" in "$PWD"/*) printf 'Keep the client JSON outside the repository.\n' >&2; exit 1 ;; esac
else
  [[ -t 0 ]] || { printf 'Run this in a private terminal or pass --client-json.\n' >&2; exit 1; }
fi
[[ -d node_modules/next ]] || { printf 'Install the root dependencies first.\n' >&2; exit 1; }
adb=$(command -v adb || printf '%s' "$HOME/Library/Android/sdk/platform-tools/adb")
device=emulator-5554
[[ -x $adb ]] && "$adb" -s "$device" get-state >/dev/null || {
  printf 'Start emulator-5554 and make adb available.\n' >&2
  exit 1
}
for port in 3000 4320; do
  if "$adb" -s "$device" reverse --list | grep -Eq "[[:space:]]tcp:$port[[:space:]]"; then
    printf 'The emulator already has a port %s reverse rule. It was not changed; clear it first.\n' "$port" >&2
    exit 1
  fi
done
if lsof -tiTCP:3000 -sTCP:LISTEN >/dev/null; then
  printf 'Port 3000 is in use. Stop the other server before running this check.\n' >&2
  exit 1
fi

scratch=$(mktemp -d "${TMPDIR:-/tmp}/zippp-oauth-smoke.XXXXXX")
chmod 700 "$scratch"
server_pid=
reverse_added=false
tty_mode=
cleanup() {
  if [[ -n $tty_mode ]]; then stty "$tty_mode" || true; fi
  if $reverse_added; then
    "$adb" -s "$device" reverse --remove tcp:4320 || true
    "$adb" -s "$device" reverse --remove tcp:3000 || true
  fi
  if [[ -n $server_pid ]]; then
    if ! kill -0 "$server_pid" 2>/dev/null; then
      # The server stopped on its own: keep its exit code and request log tail for diagnosis.
      wait "$server_pid" 2>/dev/null; printf 'server exited with %s\n' "$?" >"${TMPDIR:-/tmp}/zippp-live-server-exit.log"
      grep -viE 'secret|token|client_id|authorization' "$scratch/server.log" | tail -n 60 >>"${TMPDIR:-/tmp}/zippp-live-server-exit.log" || true
    fi
    kill "$server_pid" 2>/dev/null || true
    wait "$server_pid" 2>/dev/null || true
  fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP
mkdir -p "$scratch/apps/expo-compat/src" "$scratch/spec" "$scratch/public/rn" "$scratch/data"
cp -R src "$scratch/"
cp package.json next.config.ts next-env.d.ts tsconfig.json postcss.config.js tailwind.config.ts "$scratch/"
cp apps/expo-compat/src/{demo-api,statement-types}.ts "$scratch/apps/expo-compat/src/"
cp spec/wording.txt "$scratch/spec/"
cp public/llms.txt "$scratch/public/"
if [[ $(uname -s) == Darwin ]]; then
  cp -cR node_modules "$scratch/node_modules"
else
  cp -R node_modules "$scratch/node_modules"
fi

printf 'Building the one UI for Web in connected mode...\n'
if ! EXPO_NO_DOTENV=1 EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 CI=1 EXPO_PUBLIC_ZIPPP_CONNECTED=1 \
    npm run export:web --prefix apps/expo-compat -- --output-dir "$scratch/public/rn" >"$scratch/expo.log" 2>&1; then
  printf 'Expo Web could not be exported. No external test was run.\n' >&2
  exit 1
fi
read_client_field() {
  # Generic errors only: a parse error message could quote the file.
  node -e 'try { const j = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); const c = j.web || j.installed || {};
    const v = c[process.argv[2]]; if (typeof v !== "string" || !v) process.exit(2); process.stdout.write(v); } catch { process.exit(2); }' "$client_json" "$1" 2>/dev/null
}
if [[ -n $client_json ]]; then
  GOOGLE_CLIENT_ID=$(read_client_field client_id) || { printf 'Client JSON has no usable client_id.\n' >&2; exit 1; }
  GOOGLE_CLIENT_SECRET=$(read_client_field client_secret) || { printf 'Client JSON has no usable client_secret.\n' >&2; exit 1; }
else
  printf 'Use the existing zippp link OAuth client. Values will not echo or be written to a file.\n'
  tty_mode=$(stty -g)
  stty -echo
  printf 'Google client ID: '
  IFS= read -r GOOGLE_CLIENT_ID; printf '\nGoogle client secret: '
  IFS= read -r GOOGLE_CLIENT_SECRET; printf '\n'
  stty "$tty_mode"
  tty_mode=
fi
if [[ -z $GOOGLE_CLIENT_ID || -z $GOOGLE_CLIENT_SECRET ]]; then
  printf 'Both client values are required.\n' >&2
  exit 1
fi
# Only the private server process inherits the OAuth values, never adb or Maestro.
# Everything lives in the scratch directory and is removed on exit.
(
  cd -- "$scratch"
  export GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET
  export GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/callback
  export NEXT_TELEMETRY_DISABLED=1 ZIPPP_DATA_DIR="$scratch/data"
  export ZIPPP_CONNECTED_LEDGER=1 ZIPPP_LOCAL_SHEET_CREATE=1
  TOKEN_ENCRYPTION_KEY=$(openssl rand -hex 32)
  MOBILE_JWT_SECRET=$(openssl rand -hex 32)
  export TOKEN_ENCRYPTION_KEY MOBILE_JWT_SECRET MOBILE_API_ENABLED=true ZIPPP_LOCAL_NATIVE_OAUTH=1
  exec node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3000
) >"$scratch/server.log" 2>&1 &
server_pid=$!
unset GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET
printf 'Starting isolated ZIPPP on localhost:3000...\n'
ready=false
for ((i=0; i<90; i++)); do
  kill -0 "$server_pid" 2>/dev/null || break
  if curl --noproxy '*' -fsS --max-time 2 http://localhost:3000/llms.txt >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done
if ! $ready; then
  printf 'ZIPPP did not start on localhost:3000. Sign-in was not opened.\n' >&2
  exit 1
fi
"$adb" -s "$device" reverse tcp:3000 tcp:3000 >/dev/null
"$adb" -s "$device" reverse tcp:4320 tcp:3000 >/dev/null
reverse_added=true
"$adb" -s "$device" shell am start -a android.intent.action.VIEW \
  -d 'http://localhost:3000/api/auth/login?next=%2Frn%2Fdemo' com.android.chrome >/dev/null
printf 'In emulator Chrome, sign in with the dedicated test account and complete consent.\n'
printf 'Once ZIPPP shows "Set up my money" or Create my Sheet, tell the assistant "session ready".\n'
printf 'Do not enter credentials in chat. Leave this terminal open; Enter or Ctrl-C ends it, and it expires after one hour.\n'
if [[ -t 0 ]]; then
  IFS= read -r -t 3600 _ || true
else
  # Started by the assistant without a terminal: hold while the server runs, up to one hour.
  for ((i=0; i<720; i++)); do kill -0 "$server_pid" 2>/dev/null || break; sleep 5; done
fi
printf 'Closing the isolated localhost test session.\n'
