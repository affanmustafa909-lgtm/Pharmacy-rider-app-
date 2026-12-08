import { Platform } from 'react-native';

/**
 * Configurable API hosts for the Rider app.
 * Override at build/dev time by editing this file (or set RIDER_API_BASE below).
 * Do not hardcode production secrets here.
 */
// Physical device (Infinix) → PC LAN. Emulator can still fall back to 10.0.2.2 / 127.0.0.1.
export const RIDER_API_BASE_OVERRIDE = 'http://192.168.1.4:4000'

const DEFAULT_ANDROID = ['http://10.0.2.2:4000', 'http://127.0.0.1:4000'] as const
const DEFAULT_IOS = ['http://localhost:4000'] as const

export function getApiCandidates(): string[] {
  const override = RIDER_API_BASE_OVERRIDE.trim()
  const defaults = Platform.OS === 'android' ? [...DEFAULT_ANDROID] : [...DEFAULT_IOS]
  if (override) {
    return [override, ...defaults.filter((item) => item !== override)]
  }
  return defaults
}
