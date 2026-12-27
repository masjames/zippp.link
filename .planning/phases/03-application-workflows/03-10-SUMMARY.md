---
requirements-completed: [APP-10]
---

# Edit an unpaid scheduled payment

An upcoming payment opens the existing Payment details form with its saved values. Saving changes updates the unpaid bill and the upcoming total without recording an expense. Mark paid remains a separate action. The existing APP-10 app implementation, copy, and payment edit flow were left unchanged. The verification fix renamed the duplicate bill edit key in `src/lib/local-finance/service.test.mjs` so the local HTTP suite runs again.

## Verification

| Command or check | Result |
|---|---|
| `npm run test:local-api` | 2/2 passed, exit 0 |
| `npm test` | 123/123 passed in both Part B and C1, exit 0 each |
| `npx tsc --noEmit` | Exit 0 in the isolated Next.js build copy; `npx --no-install tsc --noEmit --incremental false` also exited 0 in the working tree |
| `npm run build` | Exit 0 in a secret-free temporary copy, 106/106 static pages generated. The first copy omitted two shared Expo sources and exited 1; including those unchanged sources resolved it. |
| `npm run typecheck --prefix apps/expo-compat` | Exit 0 |
| `npm test --prefix apps/expo-compat` | 23/23 passed, exit 0 |
| `EXPO_NO_DOTENV=1 npm run export:web --prefix apps/expo-compat -- --output-dir /tmp/zippp-03-10-export` | Exit 0 on retry with offline, noninteractive Expo; the initial tool invocation timed out at 200 seconds |
| `git diff --check` | Exit 2: four pre-existing Markdown hard breaks in `spec/themes/03-zippp-software-factory/zippp-context-for-claude.md` at lines 97, 98, 1406 and 1407 |

- The local HTTP suite covered authorization and identity/Space isolation, validation, stale and paid bill rejection, idempotent replay after restart, monthly recurrence, separate payment/undo, and unchanged balances and transactions on edit.
- Maestro 2.12.1 passed `apps/expo-compat/.maestro/network/payment-edit.android.yaml` (1 flow, exit 0) on `emulator-5554` using an isolated English `test-a` workspace. The first attempt hit an Android driver startup timeout, the first retry hit the command time limit at the Cash flow tap, and the second retry exited 1 waiting for Home during dev-client startup. The third retry passed with the dev client fully loaded, the existing driver reused, and no flow or app changes.
- Maestro saw the prefilled Rp280,000 Internet payment, saved Rp320,000, verified the forecast changed from Rp1,480,000 to Rp1,520,000, saw Mark paid still available, and found no Internet transaction in Activity. [Payment details](evidence/scheduled-payment-edit.png) and [upcoming payments](evidence/scheduled-payment-upcoming.png).
- HTTP before and after on the same temp fixture verified Internet amount 280000 → 320000, version 0 → 1, still unpaid. The seven transactions and all four IDR balances were unchanged: daily 3,800,000; wallet 350,000; cash 100,000; savings 850,000. There were zero Internet transactions. The API and Metro were stopped, the API reverse mapping was restored to `tcp:4318`, and the emulator was left running.

The whitespace gate cleared after converting the four Markdown hard breaks to backslash breaks. `git diff --check` exited 0 and `npm test` passed 123/123 (exit 0).

This evidence covers the Android emulator and the synthetic local API only. It does not verify iOS, authenticated Google integration, or production.
