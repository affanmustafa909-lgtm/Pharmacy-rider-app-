import { Platform } from 'react-native';

/**
 * Configurable API hosts for the Rider app.
 * Override at build/dev time by editing RIDER_API_BASE_OVERRIDE.
 * Do not hardcode production secrets here.
 *
 * IMPORTANT: When `debuggableVariants = []`, the Debug APK embeds a JS bundle
 * built with `--dev false`, so `__DEV__` is false at runtime. Do NOT gate the
 * LAN override on `__DEV__` alone — that sent physical Debug devices to Railway
 * (empty apply-stores + USER_NOT_FOUND for local accounts).
 *
 * Release APK: set RIDER_API_BASE_OVERRIDE to '' before assembling Release so
 * only PRODUCTION_API_BASE_URL is used.
 */
export const PRODUCTION_API_BASE_URL = 'https://hera-api-production-fd853786.up.railway.app'
/**
 * Debug device local integration — PC Wi-Fi LAN IP (Admin + Rider share :4000 / Postgres).
 * Leave empty only when intentionally testing against Railway, or for Release builds.
 */
export const RIDER_API_BASE_OVERRIDE = 'http://192.168.100.11:4000'

const DEFAULT_ANDROID = ['http://10.0.2.2:4000', 'http://127.0.0.1:4000'] as const
const DEFAULT_IOS = ['http://localhost:4000'] as const

export function getApiCandidates(): string[] {
  const override = RIDER_API_BASE_OVERRIDE.trim()
  const defaults: string[] = Platform.OS === 'android' ? [...DEFAULT_ANDROID] : [...DEFAULT_IOS]

  // Non-empty override = local device integration (bundled Debug APK workflow).
  if (override) {
    return [
      override,
      ...defaults.filter((item) => item !== override && item !== PRODUCTION_API_BASE_URL),
      PRODUCTION_API_BASE_URL,
    ]
  }

  // No override: Railway only for Release / Railway-only Debug.
  return [PRODUCTION_API_BASE_URL]
}
