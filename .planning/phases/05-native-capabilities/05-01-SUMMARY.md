---
requirements-completed: [NATIVE-01, NATIVE-02, NATIVE-03, NATIVE-04]
---

# Payment reminders, camera permission states, permission cleanup, batched Android pass

Priority 3 of the post-M4 order. Android only; iOS is blocked on this Mac (NATIVE-05).

## Payment reminders (NATIVE-01)
- `expo-notifications` added (`npx expo install`, one dependency). Local notifications only; no server
  push, no FCM configuration (Firebase logs a harmless "no default options" warning).
- `src/bill-reminders.ts` (pure): unpaid bills with the reminder on and an ISO due date get one reminder
  at 09:00 the day before, or 09:00 on the due day if the day before has passed; never in the past;
  soonest 20 kept. `tests/bill-reminders.test.mjs` (2).
- `src/notifications.ts` / `.web.ts`: Android channel "Payment reminders"; permission ask once, then
  `blocked` when Android will not ask again; schedule/cancel only ZIPPP's own reminders. Web: not
  supported, Settings says reminders work in the phone app.
- Store: turning Notifications on asks first and saves the preference only when granted (denied and
  blocked have their own messages; blocked offers Open settings). Off cancels reminders. Reminders
  re-sync when bills change, for real data only (never the preview).
- Copy: `demo.reminderTitle`, `reminderBody`, `reminderChannel`, `notificationsOn`, `notificationsBlocked`,
  `notificationsDenied`, `notificationsAppOnly`, `reminderDelivered`, `openSettings`, `cameraBlocked`.

## Camera (NATIVE-02)
A permanently denied camera permission (`canAskAgain` false) shows "Camera access is off for ZIPPP..."
with Open settings, instead of the generic photo error.

## Permissions (NATIVE-03)
Microphone was already removed (`tools:node="remove"`). `SYSTEM_ALERT_WINDOW` removed from the main
manifest (kept in the debug manifest for the dev menu). Built debug APK no longer has `RECORD_AUDIO`.
New from `expo-notifications`: `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` (reminders survive
reboot), plus Firebase push and launcher-badge permissions this app does not use; strip in a release
build review (M7). Backup of the old manifest: `~/zippp-AndroidManifest.main.pre-m5.xml`.

## Batched Android pass (NATIVE-04)
Dev client rebuilt (`./gradlew assembleDebug` with Android Studio's JDK 21 and `ANDROID_HOME`;
25 min). Emulator `-gpu host`, 3 vCPU. Fixture `AUTO_APPROVE=1` gained Space and statement endpoints.
- `m5-setup` 16 steps: sign in, create Sheet, first account.
- `m5-reminders` 15 steps: bill due in 3 days with reminder → Toggle notifications → Android prompt
  Allow → "Reminders arrive at 9:00...". `POST_NOTIFICATIONS granted=true`; AlarmManager holds the
  ZIPPP alarm at **2026-11-26 09:00** for the bill due 2026-11-27.
- `m5-space` 17 steps: create "Family", add "Family car"; fixture `spaceItems: 1`.
- `m5-statement` 16 steps: Downloads CSV → review → import 1 row; fixture Transactions 1.
- `m5-camera` 4 steps (permission revoked with `user-fixed`): blocked message and Open settings.
- Notes: revoking a permission kills the app, so relaunch before the camera flow; the larger APK
  starts in 16 to 21 s on this emulator and can hit "failed to complete startup" under load.

## Evidence
Expo 47/47, typecheck and `--noUnusedLocals` clean; Web preview and a11y sweeps pass.
Not verified: a reminder actually firing at 09:00 (scheduled alarm observed only), reboot persistence,
real hardware, iOS.
