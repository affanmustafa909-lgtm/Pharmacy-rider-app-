# Hera Rider App — Firebase Cloud Messaging setup

## Current state (client)

- Android package / `applicationId`: `com.hera.rider`
- `android/app/google-services.json` must exist locally (gitignored). Package inside the file must be `com.hera.rider`.
- Installed:
  - `@react-native-firebase/app`
  - `@react-native-firebase/messaging`
- Notifee channel: `hera_rider_orders_v3` (high importance, custom `rider_notify` sound)
- Gradle applies `com.google.gms.google-services` when `google-services.json` is present
- Client wiring:
  - Token register: `POST /rider/push-token`
  - Token clear on logout: `DELETE /rider/push-token`
  - Token refresh listener
  - Foreground: FCM `onMessage` → Notifee banner
  - Background/terminated: FCM system tray (notification payload) + `setBackgroundMessageHandler` for data-only
  - Tap → order detail when `orderNumber` is present (API re-checks ownership)
- Inbox polling remains as a fallback while the app is open

## Backend FCM (server)

Backend already has `firebase-admin` and `src/services/fcm.ts`.

Inbox write always happens. Remote FCM is best-effort and **skipped** until credentials are set.

Set **one** of these on the API host (never commit the private key):

```bash
# Option A — inline JSON string
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}

# Option B — path to the downloaded service-account JSON
GOOGLE_APPLICATION_CREDENTIALS=/secure/path/to/serviceAccount.json
```

Create the key in Firebase Console → Project settings → Service accounts → Generate new private key.

Endpoints:

- `POST /rider/push-token` `{ token, platform? }`
- `DELETE /rider/push-token` `{ token? }` or `{ all: true }`

Stale / invalid FCM tokens are deleted by `sendRiderPush` when Firebase returns registration-token errors.

## Channel / sound

- Channel id: `hera_rider_orders_v3`
- Sound: custom raw resource `rider_notify` (`android/app/src/main/res/raw/rider_notify.wav`)
- Manifest default channel meta-data matches the same id

## Deduping / rider isolation

- Backend creates one `RiderNotification` row per event for that rider, then best-effort FCM to that rider’s device tokens only
- App presents system notifications keyed by notification `id`
- Inbox list scopes `orderAccessible`; tap navigation prefers assigned orders

## Physical-device test plan

1. Ensure `google-services.json` is in `android/app/` and rebuild/install a **new** debug APK (native Firebase modules require a native rebuild).
2. Sign in as an approved rider. Allow notification permission when prompted.
3. Confirm Profile shows remote FCM active (no “Background push not configured” message).
4. **Foreground:** keep app open; trigger an assignment / reassignment from Admin. Expect a Notifee banner + sound. Tap opens the order.
5. **Background:** press Home; trigger another rider event. Expect a system notification. Tap opens the order.
6. **Terminated:** force-stop the app; trigger another event. Expect a system notification. Tap cold-starts into the order.
7. Sign out and confirm the device token is cleared (`DELETE /rider/push-token`); that device should stop receiving rider pushes for the previous session.

### Backend prerequisite for steps 4–6

Without `FIREBASE_SERVICE_ACCOUNT_JSON` or `GOOGLE_APPLICATION_CREDENTIALS` on the API server, inbox rows still appear in-app, but **remote FCM will not leave the server**. Configure the service account before claiming background/terminated delivery works end-to-end.

## Company Firebase console checklist

1. Firebase project with Android app `com.hera.rider`
2. Download `google-services.json` → `Rider-App/android/app/google-services.json`
3. Service account private key for the backend (env only; never commit)
4. Rebuild Rider App after adding Firebase native packages / config
