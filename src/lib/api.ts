import { Platform } from 'react-native';
import * as Keychain from 'react-native-keychain';

import { getApiCandidates } from '../config/apiConfig';
import type {
  AuthUser,
  OrderMessage,
  PharmacyOption,
  RiderDashboard,
  RiderEarnings,
  RiderHistoryItem,
  RiderNotification,
  RiderOrder,
  RiderProfile,
} from '../types';
import { formatLoginError as formatLoginErrorMessage } from './loginErrors';
import { withNextAction } from './orderStatus';

export { formatLoginErrorMessage as formatLoginError };

export let API_BASE: string = getApiCandidates()[0] || 'http://127.0.0.1:4000';

let token = '';
const RIDER_TOKEN_SERVICE = 'hera.rider.auth';

function riderTokenSetOptions() {
  return Platform.OS === 'android'
    ? {
        service: RIDER_TOKEN_SERVICE,
        storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
      }
    : { service: RIDER_TOKEN_SERVICE };
}

export function isTransportFailure(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes('network request failed') ||
    message.includes('failed to connect') ||
    message.includes('network error') ||
    message.includes('api timeout') ||
    message.includes('the internet connection appears to be offline')
  );
}

export type ApiError = Error & { status?: number; code?: string };

export function isAuthDenial(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const apiError = error as ApiError;
  if (apiError.status === 401) return true;
  if (apiError.status === 403) {
    const code = apiError.code || '';
    return (
      code === 'RIDER_PENDING' ||
      code === 'RIDER_REJECTED' ||
      code === 'RIDER_INACTIVE' ||
      code === 'ROLE_DENIED' ||
      /pending|rejected|inactive|not assigned|not active|no rider profile|approved hera riders/i.test(
        apiError.message || '',
      )
    );
  }
  return false;
}

async function fetchOnce(
  base: string,
  path: string,
  init: RequestInit,
  headers: Headers,
  timeoutMs = 25000,
) {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(`API timeout (${base}${path})`)), timeoutMs);
  });
  return (await Promise.race([
    fetch(`${base}${path}`, { ...init, headers }),
    timeout,
  ])) as Response;
}

async function request(path: string, init: RequestInit = {}, timeoutMs = 25000) {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const requestToken = token;
  if (requestToken) headers.set('Authorization', `Bearer ${requestToken}`);

  const candidates = getApiCandidates();
  const bases = [API_BASE, ...candidates.filter((candidate) => candidate !== API_BASE)];
  let lastError: unknown;

  for (const base of bases) {
    try {
      const response = await fetchOnce(base, path, init, headers, timeoutMs);
      API_BASE = base;
      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        let code: string | undefined;
        try {
          const payload = (await response.json()) as { message?: string; code?: string };
          if (payload.message) message = payload.message;
          code = payload.code;
        } catch {
          /* ignore */
        }
        const error = new Error(message) as ApiError;
        error.status = response.status;
        error.code = code;
        // Only clear Keychain when an authenticated request is rejected — never on login 401.
        if (response.status === 401 && requestToken && token === requestToken) {
          await clearRiderSession().catch(() => undefined);
        }
        throw error;
      }
      if (response.status === 204) return null;
      return response.json();
    } catch (error) {
      if (error instanceof Error && 'status' in error) throw error;
      lastError = error;
      if (!isTransportFailure(error)) throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Network request failed');
}

export async function persistRiderSession(sessionToken: string): Promise<void> {
  token = '';
  try {
    const stored = await Keychain.setGenericPassword(
      'rider',
      sessionToken,
      riderTokenSetOptions(),
    );
    if (!stored) throw new Error('Secure storage did not confirm the write');
    token = sessionToken;
  } catch {
    token = '';
    try {
      await Keychain.resetGenericPassword({ service: RIDER_TOKEN_SERVICE });
    } catch {
      /* ignore */
    }
    throw new Error('Could not securely save your rider session. Please try again.');
  }
}

export async function restoreRiderSession(): Promise<boolean> {
  token = '';
  try {
    const credentials = await Keychain.getGenericPassword({
      service: RIDER_TOKEN_SERVICE,
    });
    if (!credentials) return false;
    token = credentials.password;
    return true;
  } catch {
    token = '';
    return false;
  }
}

export async function clearRiderSession(): Promise<void> {
  token = '';
  try {
    await Keychain.resetGenericPassword({ service: RIDER_TOKEN_SERVICE });
  } catch {
    /* ignore */
  }
}

export function hasRiderSession() {
  return Boolean(token);
}

/** Login — only RIDER role is accepted by this app. Supports email or phone. */
export async function loginRider(identifier: string, password: string, persist = true) {
  const previousToken = token;
  token = '';
  try {
    const raw = identifier.trim();
    const looksLikeEmail = raw.includes('@');
    const body = looksLikeEmail
      ? { email: raw.toLowerCase(), password }
      : { phone: raw, password };

    const payload = (await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    })) as { token: string; user: AuthUser };

    if (payload.user.role !== 'RIDER') {
      throw Object.assign(new Error('This app is for approved Hera riders only.'), {
        status: 403,
        code: 'ROLE_DENIED',
      }) as ApiError;
    }

    if (persist) {
      await persistRiderSession(payload.token);
    } else {
      token = payload.token;
      try {
        await Keychain.resetGenericPassword({ service: RIDER_TOKEN_SERVICE });
      } catch {
        /* session-only: ignore keychain clear failures */
      }
    }
    return payload;
  } catch (error) {
    // Failed login must not destroy an already-valid Keychain session.
    token = previousToken;
    throw error;
  }
}

/** Preferred pharmacies for rider registration (preference only). */
export async function loadRiderApplyStores() {
  try {
    const payload = (await request('/auth/rider/apply-stores')) as { stores: PharmacyOption[] };
    return payload.stores || [];
  } catch (error) {
    const apiError = error as ApiError;
    // Older backends only expose /auth/rider/stores
    if (apiError?.status === 404) {
      const fallback = (await request('/auth/rider/stores')) as { stores: PharmacyOption[] };
      return fallback.stores || [];
    }
    throw error;
  }
}

/** @deprecated Use loadRiderApplyStores */
export async function loadRiderStores() {
  return loadRiderApplyStores();
}

export async function registerRider(input: {
  name: string;
  email: string;
  password: string;
  phone: string;
  vehicle?: string;
  preferredStoreId: string;
  notes?: string;
  idDocument: { uri: string; name: string; type: string };
  licenseDocument: { uri: string; name: string; type: string };
  vehicleDocument?: { uri: string; name: string; type: string };
}) {
  const form = new FormData();
  form.append('name', input.name.trim());
  form.append('email', input.email.trim().toLowerCase());
  form.append('password', input.password);
  form.append('phone', input.phone.trim());
  form.append('preferredStoreId', input.preferredStoreId);
  if (input.vehicle?.trim()) form.append('vehicle', input.vehicle.trim());
  if (input.notes?.trim()) form.append('notes', input.notes.trim());
  form.append('idDocument', {
    uri: input.idDocument.uri,
    name: input.idDocument.name,
    type: input.idDocument.type,
  } as unknown as Blob);
  form.append('licenseDocument', {
    uri: input.licenseDocument.uri,
    name: input.licenseDocument.name,
    type: input.licenseDocument.type,
  } as unknown as Blob);
  if (input.vehicleDocument) {
    form.append('vehicleDocument', {
      uri: input.vehicleDocument.uri,
      name: input.vehicleDocument.name,
      type: input.vehicleDocument.type,
    } as unknown as Blob);
  }
  return request('/auth/rider/register', { method: 'POST', body: form }, 60000) as Promise<{
    ok: boolean;
    pending: boolean;
    message: string;
  }>;
}

export async function loadRiderMe() {
  const payload = (await request('/rider/me')) as { rider: RiderProfile };
  return payload.rider;
}

export async function loadRiderDashboard() {
  const payload = (await request('/rider/dashboard')) as { dashboard: RiderDashboard };
  return payload.dashboard;
}

export async function loadSystemCurrency() {
  const payload = (await request('/system/currency')) as {
    currency: {
      code: 'PKR' | 'USD';
      symbol: string;
      name: string;
      locale: string;
      fractionDigits: number;
      convertsAmounts: false;
      updatedAt: string | null;
    };
    note?: string;
  };
  return payload.currency;
}

export async function loadRiderEarnings(options: {
  range: string;
  from?: string;
  to?: string;
}) {
  const params = new URLSearchParams({ range: options.range });
  if (options.from) params.set('from', options.from);
  if (options.to) params.set('to', options.to);
  const payload = (await request(`/rider/earnings?${params.toString()}`)) as {
    earnings: RiderEarnings;
  };
  return payload.earnings;
}

export async function loadRiderHistory(options?: {
  status?: string;
  from?: string;
  to?: string;
}) {
  const params = new URLSearchParams();
  if (options?.status) params.set('status', options.status);
  if (options?.from) params.set('from', options.from);
  if (options?.to) params.set('to', options.to);
  const q = params.toString() ? `?${params.toString()}` : '';
  const payload = (await request(`/rider/history${q}`)) as { items: RiderHistoryItem[] };
  return payload.items || [];
}

export async function setRiderAvailability(input: boolean | { online?: boolean; onBreak?: boolean }) {
  const body = typeof input === 'boolean' ? { online: input } : input;
  const payload = (await request('/rider/availability', {
    method: 'PATCH',
    body: JSON.stringify(body),
  })) as { ok: boolean; online: boolean; onBreak?: boolean; mode?: string };
  return {
    online: Boolean(payload.online),
    onBreak: Boolean(payload.onBreak),
    mode: payload.mode || (payload.online ? (payload.onBreak ? 'break' : 'online') : 'offline'),
  };
}

export async function sendRiderSupport(input: { subject: string; message: string }) {
  return request('/rider/support', {
    method: 'POST',
    body: JSON.stringify(input),
  }) as Promise<{ ok: boolean; message?: string }>;
}

export async function updateRiderProfile(input: {
  name?: string;
  email?: string;
  address?: string;
  vehicle?: string;
  vehicleRegistration?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
}) {
  const payload = (await request('/rider/me', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })) as { rider: RiderProfile };
  return payload.rider;
}

export async function changeRiderPassword(currentPassword: string, newPassword: string) {
  return request('/rider/me/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  }) as Promise<{ ok: boolean; message: string }>;
}

export async function uploadRiderPhoto(uri: string, name = 'photo.jpg', type = 'image/jpeg') {
  const form = new FormData();
  form.append('photo', { uri, name, type } as unknown as Blob);
  const payload = (await request('/rider/me/photo', { method: 'POST', body: form }, 60000)) as {
    rider: RiderProfile;
  };
  return payload.rider;
}

export async function uploadRiderDocuments(input: {
  idDocument?: { uri: string; name: string; type: string };
  licenseDocument?: { uri: string; name: string; type: string };
  vehicleDocument?: { uri: string; name: string; type: string };
}) {
  const form = new FormData();
  if (input.idDocument) {
    form.append('idDocument', {
      uri: input.idDocument.uri,
      name: input.idDocument.name,
      type: input.idDocument.type,
    } as unknown as Blob);
  }
  if (input.licenseDocument) {
    form.append('licenseDocument', {
      uri: input.licenseDocument.uri,
      name: input.licenseDocument.name,
      type: input.licenseDocument.type,
    } as unknown as Blob);
  }
  if (input.vehicleDocument) {
    form.append('vehicleDocument', {
      uri: input.vehicleDocument.uri,
      name: input.vehicleDocument.name,
      type: input.vehicleDocument.type,
    } as unknown as Blob);
  }
  const payload = (await request('/rider/me/documents', { method: 'POST', body: form }, 60000)) as {
    rider: RiderProfile;
    message?: string;
  };
  return payload;
}

export function resolveMediaUrl(path: string | null | undefined) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  const base = API_BASE.replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function normalizeOrderItems(raw: Record<string, unknown>): RiderOrder['items'] {
  const items = Array.isArray(raw.items) ? raw.items : [];
  return items.map((item) => {
    const row = (item || {}) as Record<string, unknown>;
    const rack =
      typeof row.rackLocation === 'string'
        ? row.rackLocation.trim()
        : typeof row.rack === 'string'
          ? row.rack.trim()
          : '';
    const barcode =
      typeof row.barcode === 'string'
        ? row.barcode.trim()
        : typeof row.productBarcode === 'string'
          ? row.productBarcode.trim()
          : '';
    return {
      productId: row.productId == null ? null : String(row.productId),
      name: String(row.name ?? ''),
      sku: String(row.sku ?? ''),
      unitPrice: Number(row.unitPrice ?? 0),
      quantity: Number(row.quantity ?? 0),
      lineTotal: Number(row.lineTotal ?? 0),
      // Only pass through real non-empty rack text from backend — never invent.
      rackLocation: rack || null,
      barcode: barcode || null,
    };
  });
}

function normalizeOrder(raw: Record<string, unknown>): RiderOrder {
  const number = String(raw.number ?? raw.id ?? '');
  const storeLat =
    typeof raw.storeLatitude === 'number'
      ? raw.storeLatitude
      : typeof raw.mapLat === 'number'
        ? raw.mapLat
        : null;
  const storeLng =
    typeof raw.storeLongitude === 'number'
      ? raw.storeLongitude
      : typeof raw.mapLng === 'number'
        ? raw.mapLng
        : null;
  const base = {
    ...(raw as unknown as RiderOrder),
    id: String(raw.id ?? number),
    number,
    items: normalizeOrderItems(raw),
    storeLatitude: storeLat,
    storeLongitude: storeLng,
  };
  return withNextAction(base);
}

export async function loadRiderOrders(options?: { includeCompleted?: boolean }) {
  const q = options?.includeCompleted ? '?includeCompleted=1' : '';
  const payload = (await request(`/rider/orders${q}`)) as { orders: Record<string, unknown>[] };
  return (payload.orders || []).map(normalizeOrder);
}

export async function loadRiderOrder(number: string) {
  const raw = (await request(
    `/rider/orders/${encodeURIComponent(number)}`,
  )) as Record<string, unknown>;
  return normalizeOrder(raw);
}

export async function confirmRiderOrder(number: string) {
  const raw = (await request(`/rider/orders/${encodeURIComponent(number)}/confirm`, {
    method: 'POST',
    body: JSON.stringify({}),
  })) as Record<string, unknown>;
  return normalizeOrder(raw);
}

export async function rejectRiderOrder(number: string, reason: string) {
  const raw = (await request(`/rider/orders/${encodeURIComponent(number)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })) as Record<string, unknown>;
  return normalizeOrder(raw);
}

/** Server-side pharmacy handover verification (assigned rider only). */
export async function verifyRiderPickup(number: string, code: string) {
  return request(`/rider/orders/${encodeURIComponent(number)}/verify-pickup`, {
    method: 'POST',
    body: JSON.stringify({ code }),
  }) as Promise<{
    ok: boolean;
    alreadyVerified?: boolean;
    matched?: string;
    verifiedAt?: string;
    order?: RiderOrder;
  }>;
}

export async function pickupRiderOrder(number: string) {
  const raw = (await request(`/rider/orders/${encodeURIComponent(number)}/pickup`, {
    method: 'POST',
    body: JSON.stringify({}),
  })) as Record<string, unknown>;
  return normalizeOrder(raw);
}

export async function deliverRiderOrder(
  number: string,
  options?: { collectedAmount?: number; note?: string },
) {
  const body: Record<string, unknown> = {};
  if (options?.collectedAmount != null) body.collectedAmount = options.collectedAmount;
  if (options?.note?.trim()) body.note = options.note.trim();
  const raw = (await request(`/rider/orders/${encodeURIComponent(number)}/deliver`, {
    method: 'POST',
    body: JSON.stringify(body),
  })) as Record<string, unknown>;
  return normalizeOrder(raw);
}

export type DeliveryExceptionReason =
  | 'customer_unavailable'
  | 'incorrect_address'
  | 'customer_not_answering'
  | 'customer_refused'
  | 'order_damaged'
  | 'cannot_reach_destination'
  | 'other';

export async function reportDeliveryException(
  number: string,
  reason: DeliveryExceptionReason,
  note?: string,
) {
  const raw = (await request(`/rider/orders/${encodeURIComponent(number)}/exception`, {
    method: 'POST',
    body: JSON.stringify({ reason, note: note?.trim() || undefined }),
  })) as Record<string, unknown>;
  return normalizeOrder(raw);
}

export async function markRiderArrived(number: string) {
  const payload = (await request(`/rider/orders/${encodeURIComponent(number)}/arrive`, {
    method: 'POST',
    body: JSON.stringify({}),
  })) as {
    sent: boolean;
    reused?: boolean;
    channel: string;
    expiresAt: string;
    emailStatus?: string;
    emailConfigured?: boolean;
    resendAvailableInSec?: number;
    customerEmailMasked?: string;
    order: Record<string, unknown>;
  };
  return { ...payload, order: normalizeOrder(payload.order) };
}

export async function requestDeliveryOtp(number: string, options?: { resend?: boolean }) {
  return request(`/rider/orders/${encodeURIComponent(number)}/otp/request`, {
    method: 'POST',
    body: JSON.stringify({ resend: Boolean(options?.resend) }),
  }) as Promise<{
    sent: boolean;
    reused?: boolean;
    channel: string;
    expiresAt: string;
    emailStatus?: string;
    emailConfigured: boolean;
    resendAvailableInSec?: number;
    customerEmailMasked?: string;
  }>;
}

export async function resendDeliveryOtp(number: string) {
  return request(`/rider/orders/${encodeURIComponent(number)}/otp/resend`, {
    method: 'POST',
    body: JSON.stringify({}),
  }) as Promise<{
    sent: boolean;
    channel: string;
    expiresAt: string;
    emailStatus?: string;
    emailConfigured: boolean;
    resendAvailableInSec?: number;
    customerEmailMasked?: string;
  }>;
}

export async function verifyDeliveryOtp(number: string, code: string) {
  const payload = (await request(`/rider/orders/${encodeURIComponent(number)}/otp/verify`, {
    method: 'POST',
    body: JSON.stringify({ code }),
  })) as { verified: boolean; verifiedAt: string; order: Record<string, unknown> };
  return { ...payload, order: normalizeOrder(payload.order) };
}

export async function uploadDeliveryProof(
  number: string,
  photo: {
    uri: string;
    type?: string;
    fileName?: string;
  },
  meta?: {
    kind?: 'photo' | 'signature' | 'failed_evidence';
    lat?: number | null;
    lng?: number | null;
    note?: string;
  },
) {
  const form = new FormData();
  form.append('photo', {
    uri: photo.uri,
    type: photo.type || 'image/jpeg',
    name: photo.fileName || 'delivery-proof.jpg',
  } as unknown as Blob);
  form.append('kind', meta?.kind || 'photo');
  if (meta?.lat != null) form.append('lat', String(meta.lat));
  if (meta?.lng != null) form.append('lng', String(meta.lng));
  if (meta?.note) form.append('note', meta.note);
  const payload = (await request(`/rider/orders/${encodeURIComponent(number)}/proof`, {
    method: 'POST',
    body: form,
  })) as { proof: { id: string; createdAt: string }; order: Record<string, unknown> };
  return { ...payload, order: normalizeOrder(payload.order) };
}

export async function failDelivery(
  number: string,
  input: {
    reason: string;
    note?: string;
    photo: { uri: string; type?: string; fileName?: string };
    lat?: number | null;
    lng?: number | null;
  },
) {
  const form = new FormData();
  form.append('reason', input.reason);
  if (input.note) form.append('note', input.note);
  if (input.lat != null) form.append('lat', String(input.lat));
  if (input.lng != null) form.append('lng', String(input.lng));
  form.append('photo', {
    uri: input.photo.uri,
    type: input.photo.type || 'image/jpeg',
    name: input.photo.fileName || 'failed-delivery.jpg',
  } as unknown as Blob);
  const payload = (await request(`/rider/orders/${encodeURIComponent(number)}/fail-delivery`, {
    method: 'POST',
    body: form,
  })) as { ok: boolean; proof: { id: string }; order: Record<string, unknown> };
  return { ...payload, order: normalizeOrder(payload.order) };
}

export async function loadRiderShiftStatus() {
  return request('/rider/shift') as Promise<{
    current: null | {
      id: string;
      status: string;
      startedAt: string;
      endedAt: string | null;
      breakStartedAt: string | null;
      totalBreakMs: number;
      workedMs: number;
      onBreak: boolean;
      schedule: null | { id: string; startsAt: string; endsAt: string; notes: string };
    };
    upcoming: Array<{
      id: string;
      startsAt: string;
      endsAt: string;
      notes: string;
      status: string;
    }>;
  }>;
}

export async function loadRiderShiftHistory() {
  const payload = (await request('/rider/shift/history')) as {
    shifts: Array<{
      id: string;
      status: string;
      startedAt: string;
      endedAt: string | null;
      totalBreakMs: number;
      workedMs: number;
    }>;
  };
  return payload.shifts || [];
}

export async function startRiderShift(scheduleId?: string) {
  const payload = (await request('/rider/shift/start', {
    method: 'POST',
    body: JSON.stringify(scheduleId ? { scheduleId } : {}),
  })) as { shift: Record<string, unknown> };
  return payload.shift;
}

export async function endRiderShift() {
  const payload = (await request('/rider/shift/end', { method: 'POST', body: '{}' })) as {
    shift: Record<string, unknown>;
  };
  return payload.shift;
}

export async function startRiderBreak() {
  const payload = (await request('/rider/shift/break/start', { method: 'POST', body: '{}' })) as {
    shift: Record<string, unknown>;
  };
  return payload.shift;
}

export async function endRiderBreak() {
  const payload = (await request('/rider/shift/break/end', { method: 'POST', body: '{}' })) as {
    shift: Record<string, unknown>;
  };
  return payload.shift;
}

export async function optimizeRiderRoute(input?: {
  orderNumbers?: string[];
  originLat?: number;
  originLng?: number;
}) {
  return request('/rider/route/optimize', {
    method: 'POST',
    body: JSON.stringify(input || {}),
  }) as Promise<{
    route: {
      provider: string;
      trafficAware: boolean;
      orderedStopIds: string[];
      distanceKm: number;
      durationSec: number;
      geometry: { type: string; coordinates: Array<[number, number]> } | null;
      legs: Array<{ fromId: string; toId: string; distanceKm: number; durationSec: number }>;
      warning?: string;
      stops: Array<{
        sequence: number;
        orderNumber: string;
        addressLine: string;
        lat: number;
        lng: number;
        status: string;
      }>;
    };
  }>;
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const encode = (globalThis as typeof globalThis & { btoa: (value: string) => string }).btoa;
  return encode(binary);
}

/** Authenticated proof download — returns a data URI. Never uses public storage URLs. */
export async function downloadDeliveryProof(number: string, proofId: string) {
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const candidates = getApiCandidates();
  const bases = [API_BASE, ...candidates.filter((candidate) => candidate !== API_BASE)];
  let lastError: unknown;
  for (const base of bases) {
    try {
      const response = await fetchOnce(
        base,
        `/rider/orders/${encodeURIComponent(number)}/proof/${encodeURIComponent(proofId)}`,
        { method: 'GET' },
        headers,
        30000,
      );
      API_BASE = base;
      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
          const payload = (await response.json()) as { message?: string };
          if (payload.message) message = payload.message;
        } catch {
          /* ignore */
        }
        const error = new Error(message) as ApiError;
        error.status = response.status;
        throw error;
      }
      const mime = response.headers.get('content-type') || 'image/jpeg';
      const buffer = await response.arrayBuffer();
      return `data:${mime};base64,${arrayBufferToBase64(buffer)}`;
    } catch (error) {
      if (error instanceof Error && 'status' in error) throw error;
      lastError = error;
      if (!isTransportFailure(error)) throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Network request failed');
}

export async function loadCodWallet() {
  return request('/rider/cod/wallet') as Promise<{
    unsubmittedTotal: number;
    eligible: Array<{
      orderNumber: string;
      collectedAmount: number;
      collectedAt: string;
      customerName: string;
    }>;
    submitted: Array<{
      orderNumber: string;
      collectedAmount: number;
      collectedAt: string;
      submissionId: string | null;
    }>;
  }>;
}

export async function loadCodSubmissions() {
  const payload = (await request('/rider/cod/submissions')) as {
    submissions: Array<{
      id: string;
      reference: string;
      amount: number;
      status: string;
      createdAt: string;
      orderNumbers: string[];
      outstanding: number;
    }>;
  };
  return payload.submissions ?? [];
}

export async function submitCodCash(orderNumbers: string[], note?: string) {
  const payload = (await request('/rider/cod/submissions', {
    method: 'POST',
    body: JSON.stringify({ orderNumbers, note }),
  })) as { submission: Record<string, unknown> };
  return payload.submission;
}

export async function postRiderLocation(latitude: number, longitude: number) {
  return request('/rider/location', {
    method: 'POST',
    body: JSON.stringify({ latitude, longitude }),
  }) as Promise<{ ok: boolean; recordedAt: string }>;
}

export async function loadRiderNotifications() {
  const payload = (await request('/rider/notifications')) as {
    unreadCount: number;
    notifications: RiderNotification[];
  };
  return payload;
}

export async function markRiderNotificationsRead(all = true, ids?: string[]) {
  return request('/rider/notifications/read', {
    method: 'POST',
    body: JSON.stringify(ids?.length ? { ids } : { all }),
  });
}

export async function registerRiderPushToken(
  token: string,
  platform: 'android' | 'ios' = 'android',
) {
  return request('/rider/push-token', {
    method: 'POST',
    body: JSON.stringify({ token, platform }),
  }) as Promise<{ ok: boolean; id: string; platform: string; updatedAt: string }>;
}

export async function clearRiderPushToken(token?: string) {
  return request('/rider/push-token', {
    method: 'DELETE',
    body: JSON.stringify(token ? { token } : { all: true }),
  }) as Promise<{ ok: boolean }>;
}

/** Existing backend order messaging — used when product UI supports it. */
export async function loadOrderMessages(number: string) {
  const payload = (await request(
    `/rider/orders/${encodeURIComponent(number)}/messages`,
  )) as { messages: OrderMessage[] };
  return payload.messages || [];
}

export async function postOrderMessage(number: string, body: string) {
  const payload = (await request(`/rider/orders/${encodeURIComponent(number)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })) as { message: OrderMessage };
  return payload.message;
}

