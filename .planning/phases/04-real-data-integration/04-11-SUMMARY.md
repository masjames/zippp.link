---
requirements-completed: [DATA-13]
---

# Code-free native Android Google sign-in

The opt-in Android build now opens system Chrome from **Sign in with Google**. It reuses the existing Web OAuth client and callback; no Console changes. The device keeps the verifier in SecureStore. The browser start can be used once; callback state, browser ticket and verified Google subject must agree. The browser's fixed **Return to ZIPPP** link carries no grant, token, verifier or ticket. The app claims the short-lived server result once, then verifies the issued device via `mobile/me` before storing the session. Web billing/invite/admin side effects and production mobile were not changed.

- Focused Next OAuth tests 15/15 (four native plus eleven Web callback cases): dev gate, invalid state, expiry, wrong verifier, pending state, concurrent consume and minimal native response. Root 157/157, Expo 34/34; both typechecks, isolated Next build (107/107 static pages), Expo Web export, shell and Maestro syntax and Git whitespace passed. First backend typecheck exposed an insufficiently discriminated result type; final checks passed after splitting the variants.
- Android Maestro with synthetic browser consent on `emulator-5554`, exit 0: tapped the native Google button, saw no pairing code field, went to Chrome, approved the fixture, returned via the fixed app link, saw connected state, refreshed and signed out. Fixture counters were one browser start, one approval, one redeem, two identity reads and one sign-out. An earlier run reached connected but was interrupted after a second dev-client launch; the final run passed without changing the app.
- `--hold-native-google` booted an actual isolated Next server with synthetic values and stubbed ADB. Native begin returned 201, anonymous mobile me 401, and native Sheet creation 404. It did not open a browser without the app button. ADB subprocesses did not inherit input credentials. No real OAuth endpoint, Sheets or Drive was contacted by this slice.

Live Google consent from the Android button is still pending the dedicated test account. Do not run the manual pairing checkpoint for this path. The scratch server does not attach a prior workbook automatically; no workbook creation is enabled in this live sign-in mode.
