# Hera Rider App — Firebase Cloud Messaging setup

## Current state

- Backend stores rider inbox rows in `RiderNotification` and can send FCM via `firebase-admin` when credentials are present.
- Backend endpoints:
  - `POST /rider/push-token` `{ token, platform? }`
  - `DELETE /rider/push-token` `{ token? }` or `{ all: true }`
- Rider App uses **Notifee** for Android notification channels, sound, and heads-up banners.
- **Background / terminated delivery requires a company Firebase Android app** (`com.hera.rider`) and `@react-native-firebase/messaging`.
- `@react-native-firebase/messaging` is **not** installed in `package.json` yet — only Notifee is.
- `android/app/google-services.json` is not present (only `.example`).

Without Firebase console access, the app still:

1. Writes/reads real inbox records from the backend.
2. Requests Android 13+ notification permission.
3. Shows system notifications (with **system default sound**) for **new unread inbox rows while the app is foregrounded / polled**.

## Why notifications were silent

The previous channel (`hera_rider_orders`) requested custom sound `rider_notify`, but **`android/app/src/main/res/raw/rider_notify.*` was never shipped**. Android then posted the banner without audible sound.

**Fix in code:** channel id is now `hera_rider_orders_v2` with `sound: 'default'`. Backend FCM payload uses the same channel id and default sound. Users must reinstall or keep the app long enough for the new channel to be created (Android will not rewrite sound on the old channel id).

## Company Firebase console steps (required for full push)

1. Create/select a Firebase project for Hera Pharmacy.
2. Add an Android app with package name `com.hera.rider`.
3. Download `google-services.json` into `Rider-App/android/app/google-services.json` (never commit secrets beyond the client config your org allows).
4. In Firebase → Project settings → Service accounts, generate a private key JSON for the backend.
5. On the API server, set **one** of:
   - `FIREBASE_SERVICE_ACCOUNT_JSON=<entire JSON string>`
   - or `GOOGLE_APPLICATION_CREDENTIALS=/secure/path/to/serviceAccount.json`
6. Ensure `RiderDeviceToken` exists in the database (already in schema when previously pushed).
7. Install native FCM client packages in Rider-App:

```bash
npm install @react-native-firebase/app @react-native-firebase/messaging
```

8. In `android/build.gradle` classpath, add Google services plugin; in `android/app/build.gradle` apply:

```gradle
apply plugin: "com.google.gms.google-services"
```

9. Rebuild the Android app (APK builds are out of scope for audit runs).

## Channel / sound

- Channel id: `hera_rider_orders_v2` (high importance)
- Sound: Android **system default** (`default`)
- Optional later: add `android/app/src/main/res/raw/rider_notify.wav` and point channel + FCM sound back to `rider_notify` with a new channel id (`v3`)

## Deduping

- Backend creates one `RiderNotification` row per event, then best-effort FCM.
- App presents system notifications keyed by notification `id` to avoid duplicate banners/sounds.
