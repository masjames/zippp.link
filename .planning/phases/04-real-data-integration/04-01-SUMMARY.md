---
requirements-completed: [DATA-01]
---

# Credential-free Web OAuth callback rehearsal

The owner chose to reuse the `zippp link` Web client with the existing `http://localhost:3000/api/auth/callback` redirect. No OAuth registration or configuration was changed. This slice exercises the actual Next handler and response using synthetic provider, cookie inputs and persistence dependencies. It keeps the existing verified-subject resolver and redirect validation. The route now emits a fixed log line rather than a provider/storage exception message.

## Verified

- `npm run test:oauth-callback`: 11/11, exit 0. Identical emails with different verified subjects receive different storage/session bindings. The callback rejects missing or mismatched state, incomplete grants and unknown subjects without persisting grants or minting sessions. An unsafe return path falls back to `/app`; failures do not mint sessions. The log redaction check failed before the implementation fix and passed afterward.
- `CI=1 npm test`: 134/134, exit 0. Expo suite: 23/23, exit 0. Root `npx --no-install tsc --noEmit --incremental false` and Expo `npm run typecheck --prefix apps/expo-compat` both exited 0.
- `npm run build`: exit 0, 106/106 static pages in a temporary source copy without environment files. `EXPO_NO_DOTENV=1 EXPO_OFFLINE=1 npm run export:web --prefix apps/expo-compat`: exit 0. GSD plan structure validation and `git diff --check` passed.

## Boundary and next step

No credentials, external provider calls or production activity. The test does not verify Google consent, the real persisted session, mobile auth, or any Sheets and Drive operations. Before using the existing client in a live localhost OAuth check, obtain explicit permission for Google sign-in calls and confirmation of a dedicated test account. Keep this next check sign-in only; do not read or write Sheets/Drive.
