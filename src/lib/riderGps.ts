import { AppState, type AppStateStatus, type NativeEventSubscription } from 'react-native';

import { isTransportFailure, loadRiderOrders, postRiderLocation } from './api';
import { ensureLocationPermission, getCurrentPosition, classifyLocationError } from './location';
import { isActiveOrder } from './orderStatus';

export type GpsRuntimeStatus =
  | 'idle'
  | 'checking'
  | 'permission_denied'
  | 'gps_disabled'
  | 'network_error'
  | 'active'
  | 'no_active_delivery'
  | 'error';

export type GpsSnapshot = {
  status: GpsRuntimeStatus;
  message: string;
  lastSentAt: string | null;
  activeOrderNumbers: string[];
  latitude: number | null;
  longitude: number | null;
};

type Listener = (snapshot: GpsSnapshot) => void;

const ACTIVE_POLL_MS = 45000;
const ORDER_CHECK_MS = 60000;
const MIN_SEND_GAP_MS = 20000;

let running = false;
let pingTimer: ReturnType<typeof setInterval> | null = null;
let orderTimer: ReturnType<typeof setInterval> | null = null;
let appStateSub: NativeEventSubscription | null = null;
let inFlight = false;
let lastSendAtMs = 0;
let activeOrderNumbers: string[] = [];
let listeners = new Set<Listener>();

let snapshot: GpsSnapshot = {
  status: 'idle',
  message: 'GPS idle',
  lastSentAt: null,
  activeOrderNumbers: [],
  latitude: null,
  longitude: null,
};

function publish(next: Partial<GpsSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener(snapshot));
}

export function getGpsSnapshot(): GpsSnapshot {
  return snapshot;
}

export function subscribeGps(listener: Listener): () => void {
  listeners.add(listener);
  listener(snapshot);
  return () => {
    listeners.delete(listener);
  };
}

async function refreshActiveOrders(): Promise<string[]> {
  try {
    const orders = await loadRiderOrders({ includeCompleted: false });
    activeOrderNumbers = orders.filter(isActiveOrder).map((order) => order.number);
    return activeOrderNumbers;
  } catch (error) {
    if (isTransportFailure(error)) {
      publish({
        status: 'network_error',
        message: 'Network unavailable — will retry GPS when connected.',
        activeOrderNumbers,
      });
    }
    return activeOrderNumbers;
  }
}

async function sendOnce(force = false): Promise<void> {
  if (inFlight) return;
  if (!force && Date.now() - lastSendAtMs < MIN_SEND_GAP_MS) return;

  inFlight = true;
  publish({ status: 'checking', message: 'Checking location…', activeOrderNumbers });

  try {
    const numbers = await refreshActiveOrders();
    if (!numbers.length) {
      publish({
        status: 'no_active_delivery',
        message: 'No active delivery — live GPS paused.',
        activeOrderNumbers: [],
        latitude: null,
        longitude: null,
      });
      return;
    }

    const allowed = await ensureLocationPermission();
    if (!allowed) {
      publish({
        status: 'permission_denied',
        message: 'Location permission denied. Enable it to share live delivery GPS.',
        activeOrderNumbers: numbers,
      });
      return;
    }

    let pos: { latitude: number; longitude: number };
    try {
      pos = await getCurrentPosition();
    } catch (error) {
      const kind = classifyLocationError(error);
      publish({
        status: kind === 'gps_disabled' ? 'gps_disabled' : 'error',
        message:
          kind === 'gps_disabled'
            ? 'GPS is turned off. Enable device location for live tracking.'
            : error instanceof Error
              ? error.message
              : 'Could not read GPS position',
        activeOrderNumbers: numbers,
      });
      return;
    }

    try {
      const result = await postRiderLocation(pos.latitude, pos.longitude);
      lastSendAtMs = Date.now();
      publish({
        status: 'active',
        message: `Live GPS sharing for ${numbers.length} active order${numbers.length === 1 ? '' : 's'}.`,
        lastSentAt: result.recordedAt,
        activeOrderNumbers: numbers,
        latitude: pos.latitude,
        longitude: pos.longitude,
      });
    } catch (error) {
      if (isTransportFailure(error)) {
        publish({
          status: 'network_error',
          message: 'Location read OK, but network failed. Will retry.',
          activeOrderNumbers: numbers,
          latitude: pos.latitude,
          longitude: pos.longitude,
        });
        return;
      }
      publish({
        status: 'error',
        message: error instanceof Error ? error.message : 'Could not send location',
        activeOrderNumbers: numbers,
        latitude: pos.latitude,
        longitude: pos.longitude,
      });
    }
  } finally {
    inFlight = false;
  }
}

function clearTimers() {
  if (pingTimer) {
    clearInterval(pingTimer);
    pingTimer = null;
  }
  if (orderTimer) {
    clearInterval(orderTimer);
    orderTimer = null;
  }
}

function onAppState(next: AppStateStatus) {
  if (!running) return;
  if (next === 'active') {
    void sendOnce(true);
  }
}

/**
 * Single app-wide GPS loop for authenticated riders.
 * Posts to POST /rider/location only while at least one assigned delivery is active.
 */
export function startRiderGpsLoop() {
  if (running) return;
  running = true;
  clearTimers();
  appStateSub?.remove();
  appStateSub = AppState.addEventListener('change', onAppState);
  void sendOnce(true);
  pingTimer = setInterval(() => void sendOnce(false), ACTIVE_POLL_MS);
  orderTimer = setInterval(() => {
    void refreshActiveOrders().then((numbers) => {
      if (!numbers.length) {
        publish({
          status: 'no_active_delivery',
          message: 'No active delivery — live GPS paused.',
          activeOrderNumbers: [],
        });
      } else if (snapshot.status === 'no_active_delivery' || snapshot.status === 'idle') {
        void sendOnce(true);
      }
    });
  }, ORDER_CHECK_MS);
}

export function stopRiderGpsLoop() {
  running = false;
  clearTimers();
  appStateSub?.remove();
  appStateSub = null;
  publish({
    status: 'idle',
    message: 'GPS idle',
    activeOrderNumbers: [],
    latitude: null,
    longitude: null,
  });
}

/** Force an immediate ping (e.g. after confirm/pickup/deliver). Deduped by MIN_SEND_GAP. */
export async function pingRiderGpsNow(force = true) {
  await sendOnce(force);
}
