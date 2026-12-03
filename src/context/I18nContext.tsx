import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nManager } from 'react-native';

import { translate, type TranslationKey } from '../i18n/translations';
import { loadRiderPrefs, saveRiderPrefs, type AppLanguage } from '../lib/prefs';

type I18nState = {
  language: AppLanguage;
  isUrdu: boolean;
  t: (key: TranslationKey) => string;
  setLanguage: (lang: AppLanguage) => void;
  booting: boolean;
};

const I18nContext = createContext<I18nState | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void loadRiderPrefs().then((prefs) => {
      if (!cancelled) {
        setLanguageState(prefs.language);
        setBooting(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    void saveRiderPrefs({ language: lang });
    // Keep LTR layout for form fields; Urdu copy still renders correctly.
    if (I18nManager.isRTL) {
      I18nManager.allowRTL(false);
      I18nManager.forceRTL(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      language,
      isUrdu: language === 'ur',
      t: (key: TranslationKey) => translate(language, key),
      setLanguage,
      booting,
    }),
    [language, setLanguage, booting],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
