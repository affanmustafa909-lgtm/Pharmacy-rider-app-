import { PermissionsAndroid, Platform } from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  AuthorizationStatus,
  EventType,
} from '@notifee/react-native';
import { getApps } from '@react-native-firebase/app';
import {
  deleteToken,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission as requestMessagingPermission,
  setBackgroundMessageHandler,
  type RemoteMessage,
} from '@react-native-firebase/messaging';

import { navigateToOrderDetail } from '../navigation/navigationRef';
import {
  clearRiderPushToken,
  loadRiderNotifications,
  registerRiderPushToken,
} from './api';

function orderNumberFromData(data?: Record<string, unknown> | null): string {
  if (!data) return '';
  const direct = data.orderNumber;
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  const nested = data.number;
  if (typeof nested === 'string' && nested.trim()) return nested.trim();
  return '';
}

function isOrderAccessible(data?: Record<string, unknown> | null): boolean {
  if (!data) return false;
  if (data.orderAccessible === false || data.orderAccessible === 'false') return false;
  if (data.orderAccessible === true || data.orderAccessible === 'true') return true;
  // FCM payloads from backend omit orderAccessible; presence of orderNumber from
  // a rider-targeted push is enough to open details — ownership is re-checked by API.
  if (typeof data.orderNumber === 'string' && data.orderNumber.trim()) return true;
  if (typeof data.number === 'string' && data.number.trim()) return true;
  return false;
}

function openOrderFromData(data?: Record<string, unknown> | null) {
  const orderNumber = orderNumberFromData(data);
  if (!orderNumber) return;
  if (!isOrderAccessible(data)) return;
  navigateToOrderDetail(orderNumber);
}

function remoteDataAsRecord(
  data?: Record<string, unknown> | null,
): Record<string, unknown> | undefined {
  if (!data) return undefined;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value == null) continue;
    out[key] = value;
  }
  return out;
}

/**
 * Channel id bumped to v2: the previous `hera_rider_orders` channel referenced a
 * missing `rider_notify` raw sound, which made banners silent on Android.
 * Android does not update sound for an existing channel id — a new id is required.
 */
export const RIDER_ORDER_CHANNEL_ID = 'hera_rider_orders_v2';

const presentedIds = new Set<string>();
let bootstrapped = false;
let permissionDenied = false;
let fcmUnavailableReason = '';
let unsubscribeTokenRefresh: (() => void) | null = null;
let unsubscribeForegroundMessage: (() => void) | null = null;
let unsubscribeOpenedApp: (() => void) | null = null;
let lastRegisteredToken = '';
let backgroundHandlersRegistered = false;

function isFirebaseReady() {
  try {
    return getApps().length > 0;
  } catch {
    return false;
  }
}

function messagingInstance() {
  if (!isFirebaseReady()) {
    throw new Error(
      'Firebase not configured (add android/app/google-services.json for FCM)',
    );
  }
  return getMessaging();
}

export function getPushSetupStatus() {
  return {
    permissionDenied,
    fcmUnavailableReason,
    channelId: RIDER_ORDER_CHANNEL_ID,
    tokenRegistered: Boolean(lastRegisteredToken) && !fcmUnavailableReason,
    messagingReady: true,
  };
}

export async function ensureRiderNotificationChannel() {
  await notifee.createChannel({
    id: RIDER_ORDER_CHANNEL_ID,
    name: 'Hera Rider Orders',
    description: 'New assignments, reassignments, and delivery updates',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    // System default sound — custom `rider_notify` is optional and not shipped yet.
    sound: 'default',
    vibration: true,
    lights: true,
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    if (result !== PermissionsAndroid.RESULTS.GRANTED) {
      permissionDenied = true;
      return false;
    }
  }

  try {
    await requestMessagingPermission(messagingInstance());
  } catch {
    /* Android may no-op; Notifee path below remains authoritative for UI permission */
  }

  const settings = await notifee.requestPermission();
  const ok =
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
    settings.authorizationStatus === AuthorizationStatus.PROVISIONAL;
  permissionDenied = !ok;
  return ok;
}

export async function displayRiderNotification(input: {
  id: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}) {
  if (presentedIds.has(input.id)) return;
  presentedIds.add(input.id);
  if (presentedIds.size > 200) {
    const first = presentedIds.values().next().value as string | undefined;
    if (first) presentedIds.delete(first);
  }

  await ensureRiderNotificationChannel();
  await notifee.displayNotification({
    id: input.id,
    title: input.title,
    body: input.body,
    data: Object.fromEntries(
      Object.entries(input.data || {}).map(([key, value]) => [
        key,
        typeof value === 'string' ? value : JSON.stringify(value),
      ]),
    ),
    android: {
      channelId: RIDER_ORDER_CHANNEL_ID,
      pressAction: { id: 'default' },
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      sound: 'default',
      smallIcon: 'ic_launcher',
    },
  });
}

async function displayFromRemoteMessage(remoteMessage: RemoteMessage) {
  const id =
    remoteMessage.messageId ||
    remoteMessage.data?.notificationId ||
    `fcm-${Date.now()}`;
  const title =
    remoteMessage.notification?.title || remoteMessage.data?.title || 'Hera Rider';
  const body =
    remoteMessage.notification?.body ||
    remoteMessage.data?.body ||
    'New delivery update';
  await displayRiderNotification({
    id: String(id),
    title: String(title),
    body: String(body),
    data: remoteDataAsRecord(remoteMessage.data),
  });
}

async function persistToken(token: string) {
  if (!token) throw new Error('FCM returned an empty token');
  await registerRiderPushToken(token, Platform.OS === 'ios' ? 'ios' : 'android');
  lastRegisteredToken = token;
  fcmUnavailableReason = '';
}

/**
 * Register FCM token with backend and wire foreground / open handlers.
 * Background handler must already be registered from index.js.
 */
export async function registerPushTokenWithBackend(): Promise<{
  registered: boolean;
  reason?: string;
}> {
  try {
    const allowed = await requestNotificationPermission();
    if (!allowed) {
      fcmUnavailableReason = 'Notification permission denied';
      return { registered: false, reason: fcmUnavailableReason };
    }

    const messaging = messagingInstance();

    if (Platform.OS === 'ios') {
      await registerDeviceForRemoteMessages(messaging);
    }

    const token = await getToken(messaging);
    await persistToken(token);

    unsubscribeTokenRefresh?.();
    unsubscribeTokenRefresh = onTokenRefresh(messaging, (next: string) => {
      void persistToken(next).catch(() => undefined);
    });

    unsubscribeForegroundMessage?.();
    unsubscribeForegroundMessage = onMessage(messaging, async (remoteMessage: RemoteMessage) => {
      // Foreground: system tray does not show notification payloads — use Notifee.
      await displayFromRemoteMessage(remoteMessage);
    });

    unsubscribeOpenedApp?.();
    unsubscribeOpenedApp = onNotificationOpenedApp(messaging, (remoteMessage: RemoteMessage) => {
      openOrderFromData(remoteDataAsRecord(remoteMessage.data));
    });

    const initial = await getInitialNotification(messaging).catch(() => null);
    if (initial?.data) {
      setTimeout(() => openOrderFromData(remoteDataAsRecord(initial.data)), 450);
    }

    return { registered: true };
  } catch (error) {
    const reason =
      error instanceof Error
        ? `FCM token registration failed: ${error.message}`
        : 'FCM token registration failed';
    fcmUnavailableReason = reason;
    return { registered: false, reason };
  }
}

export async function unregisterPushTokenOnLogout() {
  unsubscribeTokenRefresh?.();
  unsubscribeTokenRefresh = null;
  unsubscribeForegroundMessage?.();
  unsubscribeForegroundMessage = null;
  unsubscribeOpenedApp?.();
  unsubscribeOpenedApp = null;

  try {
    const messaging = messagingInstance();
    const token = lastRegisteredToken || (await getToken(messaging).catch(() => ''));
    await clearRiderPushToken(token || undefined);
    if (token) await deleteToken(messaging).catch(() => undefined);
  } catch {
    await clearRiderPushToken(undefined).catch(() => undefined);
  } finally {
    lastRegisteredToken = '';
  }
}

/** Foreground inbox sync: surfaces new backend rows as system notifications (deduped by id). */
export async function syncInboxToSystemNotifications() {
  const payload = await loadRiderNotifications();
  const unread = (payload.notifications || []).filter((item) => !item.read);
  for (const item of unread.slice(0, 10)) {
    const data =
      item.data && typeof item.data === 'object'
        ? {
            ...(item.data as Record<string, unknown>),
            orderAccessible: item.orderAccessible === true,
            type: (item.data as Record<string, unknown>).type ?? item.type,
          }
        : { type: item.type, orderAccessible: item.orderAccessible === true };
    await displayRiderNotification({
      id: item.id,
      title: item.title,
      body: item.body,
      data,
    });
  }
  return payload;
}

function wireNotifeePressHandlers() {
  notifee.onForegroundEvent(({ type, detail }) => {
    if (type !== EventType.PRESS) return;
    openOrderFromData(detail.notification?.data as Record<string, unknown> | undefined);
  });

  notifee
    .getInitialNotification()
    .then((initial) => {
      openOrderFromData(initial?.notification?.data as Record<string, unknown> | undefined);
    })
    .catch(() => undefined);
}

/** Called from index.js so background taps work even before React mounts. */
export function registerNotifeeBackgroundHandler() {
  notifee.onBackgroundEvent(async ({ type, detail }) => {
    if (type !== EventType.PRESS) return;
    const data = detail.notification?.data as Record<string, unknown> | undefined;
    setTimeout(() => openOrderFromData(data), 600);
  });
}

/**
 * Must run in index.js before AppRegistry.
 * Handles data-only FCM while backgrounded. Notification+data messages are also
 * shown by the system tray; we still display via Notifee when notification is absent.
 */
export function registerFcmBackgroundHandler() {
  if (backgroundHandlersRegistered) return;
  if (!isFirebaseReady()) {
    fcmUnavailableReason =
      'Firebase not configured (add android/app/google-services.json for FCM)';
    return;
  }

  backgroundHandlersRegistered = true;
  setBackgroundMessageHandler(messagingInstance(), async (remoteMessage: RemoteMessage) => {
    await ensureRiderNotificationChannel();
    if (!remoteMessage.notification) {
      await displayFromRemoteMessage(remoteMessage);
    }
  });
}

export async function bootstrapRiderPush() {
  if (bootstrapped) return getPushSetupStatus();
  bootstrapped = true;
  await ensureRiderNotificationChannel();
  await registerPushTokenWithBackend();
  wireNotifeePressHandlers();
  return getPushSetupStatus();
}
