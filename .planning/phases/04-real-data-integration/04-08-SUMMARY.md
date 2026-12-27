---
requirements-completed: [DATA-10]
---

# Native Expo authentication in development

The opt-in native build uses the existing Web pairing-code contract, then validates the device bearer with `mobile/me` before showing the workspace. It stores the revocable device session in SecureStore, rechecks it on launch/foreground, and clears it after accepted sign-out or a rejected/restored credential. No client Google credential, billing controls or production mobile enablement were added. The native screen currently reports the workspace; native Sheet creation is a separate slice.

- A root route test ran the real development pair-generate, claim, `mobile/me` and logout handlers with synthetic Web identity, in-memory device/auth state, test signing input and no provider I/O. Gate-off returned 404, anonymous requests were denied, a code was single-use and logout revoked the device.
- Seven client loopback HTTP tests covered successful bind/restore/sign-out, invalid code, mismatched device, revocation, expiry/corruption, outages and no non-loopback origins. Root 148/148 and Expo 30/30 passed. Both typechecks, isolated Next build (106/106 static pages), Expo Web export and Git whitespace passed.
- Android Maestro on `emulator-5554` rejected an invalid code, accepted one synthetic pairing, reopened the installed app from a stopped process and signed out. The fixture counted one accepted pairing, two server identity checks including after restart, and one successful revocation. First run exposed Web-only `document.cookie` in the language hook; guarding it restored native startup and the full flow passed (exit 0). Metro, fixture and their reverse rules were removed; existing reverse rules were preserved.

No Google calls, live browser-to-native pairing, iOS runtime, or production mobile proof in this slice.
