---
requirements-completed: [DATA-11]
---

# Native Expo first-workbook creation in development

The opted-in native pairing screen now offers an explicit Create sheet action when the validated device has no workspace. The localhost-only backend additionally requires the mobile gate and a validated device bearer. It derives the Google owner from that bearer and passes it explicitly into lookup, create, header initialization and workspace persistence. No caller-provided owner or browser cookie can select the account. It refuses existing workspaces and reserves a durable first-workbook slot per owner inside the scratch server, including concurrent attempts with different titles. No ambiguous request is retried automatically. The app shows a new connection only after a fresh `mobile/me` check agrees with the create response.

- Server focused tests 5/5 passed: deployment/nonloopback/gate-off rejection, cookie/invalid/revoked denial, exact owner mapping and isolation, no replacement, idempotent same-name replay and concurrent/unknown outcome safety.
- Root tests 153/153 and Expo 32/32 passed. Both typechecks, isolated Next build (107/107 static pages), Expo Web export, plan structure and Git whitespace passed. Host verification blocked non-loopback traffic; provider boundaries were mocked.
- Native Android Maestro `native-sheet.android.yaml` passed (exit 0): paired, verified no Sheet, explicitly submitted a name, saw the connection after revalidation, rechecked it and signed out. The isolated loopback fixture counted exactly one create and three authenticated reads. Existing Web port mappings were preserved; only the temporary native Metro/fixture and their mappings were stopped.

No real Google call or second workbook was created. The Android emulator flow and separate backend tests use synthetic data. Actual browser-to-native pairing and Google provider operation, iOS runtime, cross-run durable idempotency and production readiness remain separate gates.
