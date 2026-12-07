import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export type LocationErrorKind = 'permission' | 'gps_disabled' | 'timeout' | 'unavailable' | 'unknown';

export async function ensureLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const fine = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'Location for deliveries',
      message: 'Hera Rider needs your location so customers can track your delivery.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );
  return fine === PermissionsAndroid.RESULTS.GRANTED;
}

export function classifyLocationError(error: unknown): LocationErrorKind {
  const message = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  const code =
    typeof error === 'object' && error && 'code' in error
      ? Number((error as { code?: number }).code)
      : NaN;

  // @react-native-community/geolocation: 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT
  if (code === 1 || message.includes('permission')) return 'permission';
  if (
    code === 2 ||
    message.includes('disabled') ||
    message.includes('location provider') ||
    message.includes('no location provider') ||
    message.includes('settings')
  ) {
    return 'gps_disabled';
  }
  if (code === 3 || message.includes('timeout')) return 'timeout';
  if (message.includes('unavailable')) return 'unavailable';
  return 'unknown';
}

export function getCurrentPosition(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      (error) => {
        const kind = classifyLocationError(error);
        const message =
          kind === 'permission'
            ? 'Location permission denied'
            : kind === 'gps_disabled'
              ? 'GPS is disabled on this device'
              : kind === 'timeout'
                ? 'GPS timed out — move outdoors or retry'
                : error.message || 'Could not read GPS position';
        const wrapped = new Error(message) as Error & { code?: number; kind?: LocationErrorKind };
        wrapped.code = error.code;
        wrapped.kind = kind;
        reject(wrapped);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 },
    );
  });
}
