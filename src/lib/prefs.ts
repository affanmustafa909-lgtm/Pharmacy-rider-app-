import * as Keychain from 'react-native-keychain';

const SERVICE = 'hera.rider.prefs';

export type AppLanguage = 'en' | 'ur';
export type AppThemeMode = 'light' | 'dark' | 'system';

export type RiderPrefs = {
  language: AppLanguage;
  themeMode: AppThemeMode;
};

const DEFAULTS: RiderPrefs = {
  language: 'en',
  themeMode: 'light',
};

export async function loadRiderPrefs(): Promise<RiderPrefs> {
  try {
    const stored = await Keychain.getGenericPassword({ service: SERVICE });
    if (!stored || !stored.password) return { ...DEFAULTS };
    const parsed = JSON.parse(stored.password) as Partial<RiderPrefs>;
    return {
      language: parsed.language === 'ur' ? 'ur' : 'en',
      themeMode:
        parsed.themeMode === 'dark' || parsed.themeMode === 'system'
          ? parsed.themeMode
          : 'light',
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export async function saveRiderPrefs(patch: Partial<RiderPrefs>): Promise<RiderPrefs> {
  const current = await loadRiderPrefs();
  const next: RiderPrefs = {
    language: patch.language ?? current.language,
    themeMode: patch.themeMode ?? current.themeMode,
  };
  await Keychain.setGenericPassword('prefs', JSON.stringify(next), {
    service: SERVICE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
  });
  return next;
}
