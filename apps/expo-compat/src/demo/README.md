# The one UI (`/demo`)

18 screens over one store. Android and Web run the same files.

```
app/demo.tsx            route: <DemoProvider><DemoShell/></DemoProvider>
src/demo/store.tsx      all state, effects and actions (useDemoController); screens read useDemo()
src/demo/shell.tsx      connection gate, status bar, header, sidebar, bottom tabs
src/demo/model.ts       Screen list, titles, back targets, sample-data copy, money/date helpers
src/demo/styles.ts      StyleSheet
src/demo/screens/*.tsx  one component per screen, no local state
src/demo/screens/index.ts  Screen -> component map
```

Edit a screen: open only its file in `screens/`. It destructures what it needs from `useDemo()`.
Add a screen: add the key to `Screen`, `screens`, `titleKeys` (and `backTargets`) in `model.ts`,
create `screens/<Name>Screen.tsx`, register it in `screens/index.ts`.
New state or actions go in `store.tsx` and are returned from `useDemoController`.
Controls come from `src/ui` (Button, TextField, Choice, SelectField); copy from `spec/wording.txt`.

Modes: connected (`EXPO_PUBLIC_ZIPPP_CONNECTED=1`, the user's Sheet), local fixtures
(`EXPO_PUBLIC_ZIPPP_LOCAL_API=1`, dev only), otherwise an in-memory preview.
Checks: `e2e/preview-screens.web.mjs` (all screens, preview), `e2e/connected-*.web.mjs`,
`.maestro/network/connected-one-ui.android.yaml`.

## Build the connected Web candidate

Run from a clean source copy with both npm lockfiles installed (`npm ci` at the root and
`npm ci --prefix apps/expo-compat`):

```sh
npm run build:connected-web
npm run start -- --hostname 127.0.0.1 --port 4315
```

The build exports Expo in connected mode into a temporary directory, packages it under `public/rn`,
and builds Next. It fails rather than mixing with an existing `public/rn` or reusing `dist`.
The Expo flag only selects the client mode. The server still requires `ZIPPP_CONNECTED_LEDGER=1`
and an authenticated session for connected data. Leave that flag off and use a credential-free local
server for this integrated smoke:

```sh
ZIPPP_WEB_URL=http://127.0.0.1:4315/rn/demo node --experimental-transform-types \
  --loader ./scripts/ts-loader.mjs apps/expo-compat/e2e/connected-gate.web.mjs
```

After editing `spec/wording.txt`, run `node scripts/generate-copy.mjs` (the npm `start`, `web`,
`typecheck` and `export:web` scripts do it) before starting Metro with `npx expo start`. A missing
key throws `Missing app wording` and blanks the screen. Metro started with `CI=1` does not watch
files; restart it after edits.

Every control is a `src/ui` part, so on Web `window.zipppAgent.snapshot()` lists each screen's
buttons, inputs, radio groups and selects by label (dev builds only).
