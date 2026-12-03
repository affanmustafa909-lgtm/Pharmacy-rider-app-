import { PermissionsAndroid, Platform } from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  AuthorizationStatus,
  EventType,
} from '@notifee/react-native';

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

/**
 * Channel id bumped to v2: the previous `hera_rider_orders` channel referenced a
 * missing `rider_notify` raw sound, which made banners silent on Android.
 * Android does not update sound for an existing channel id — a new id is required.
 */
export const RIDER_ORDER_CHANNEL_ID = 'hera_rider_orders_v2';

const presentedIds = new Set<string>();
let bootstrapped = false;
let permissionDenied = false;
let fcmUnavailableReason =
  'Firebase Cloud Messaging is not wired yet. Add android/app/google-services.json from the company Firebase project and install @react-native-firebase/messaging to enable background/terminated push.';

export function getPushSetupStatus() {
  return {
    permissionDenied,
    fcmUnavailableReason,
    channelId: RIDER_ORDER_CHANNEL_ID,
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

/**
 * Attempt FCM token registration when @react-native-firebase/messaging is installed
 * and google-services.json is present. Otherwise keeps local/in-app notification path only.
 */
export async function registerPushTokenWithBackend(): Promise<{
  registered: boolean;
  reason?: string;
}> {
  try {
    // Lazy require so the app still runs before Firebase packages are added.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const messagingModule = require('@react-native-firebase/messaging') as {
      default: () => {
        requestPermission: () => Promise<number>;
        getToken: () => Promise<string>;
        onTokenRefresh: (cb: (token: string) => void) => () => void;
      };
    };
    const instance = messagingModule.default();
    await instance.requestPermission();
    const token = await instance.getToken();
    if (!token) {
      return { registered: false, reason: 'FCM returned an empty token' };
    }
    await registerRiderPushToken(token, Platform.OS === 'ios' ? 'ios' : 'android');
    fcmUnavailableReason = '';
    instance.onTokenRefresh((next) => {
      void registerRiderPushToken(next, Platform.OS === 'ios' ? 'ios' : 'android').catch(
        () => undefined,
      );
    });
    return { registered: true };
  } catch (error) {
    const reason =
      error instanceof Error
        ? `${fcmUnavailableReason} (${error.message})`
        : fcmUnavailableReason;
    return { registered: false, reason };
  }
}

export async function unregisterPushTokenOnLogout() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const messagingModule = require('@react-native-firebase/messaging') as {
      default: () => {
        getToken: () => Promise<string>;
        deleteToken: () => Promise<void>;
      };
    };
    const instance = messagingModule.default();
    const token = await instance.getToken().catch(() => '');
    await clearRiderPushToken(token || undefined);
    if (token) await instance.deleteToken().catch(() => undefined);
  } catch {
    await clearRiderPushToken(undefined).catch(() => undefined);
  }
}

/** Foreground inbox sync: surfaces new backend rows as system notifications (deduped by id). */
export async function syncInboxToSystemNotifications() {
  const payload = await loadRiderNotifications();
  const unread = (payload.notifications || []).filter((item) => !item.read);
  for (const item of unread.slice(0, 10)) {
    await displayRiderNotification({
      id: item.id,
      title: item.title,
      body: item.body,
      data:
        item.data && typeof item.data === 'object'
          ? (item.data as Record<string, unknown>)
          : { type: item.type },
    });
  }
  return payload;
}

export async function bootstrapRiderPush() {
  if (bootstrapped) return getPushSetupStatus();
  bootstrapped = true;
  await ensureRiderNotificationChannel();
  await requestNotificationPermission();
  await registerPushTokenWithBackend();

  notifee.onForegroundEvent(({ type, detail }) => {
    if (type !== EventType.PRESS) return;
    const orderNumber = orderNumberFromData(
      detail.notification?.data as Record<string, unknown> | undefined,
    );
    if (orderNumber) navigateToOrderDetail(orderNumber);
  });

  notifee.getInitialNotification().then((initial) => {
    const orderNumber = orderNumberFromData(
      initial?.notification?.data as Record<string, unknown> | undefined,
    );
    if (orderNumber) {
      setTimeout(() => navigateToOrderDetail(orderNumber), 400);
    }
  }).catch(() => undefined);

  return getPushSetupStatus();
}
