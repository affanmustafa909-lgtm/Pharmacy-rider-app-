import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { loadRiderPrefs, saveRiderPrefs, type AppThemeMode } from '../lib/prefs';
import { darkColors, lightColors, type AppColors } from '../theme';

type ThemeState = {
  colors: AppColors;
  isDark: boolean;
  themeMode: AppThemeMode;
  setThemeMode: (mode: AppThemeMode) => void;
  booting: boolean;
};

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [themeMode, setThemeModeState] = useState<AppThemeMode>('light');
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void loadRiderPrefs().then((prefs) => {
      if (!cancelled) {
        setThemeModeState(prefs.themeMode);
        setBooting(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setThemeMode = useCallback((mode: AppThemeMode) => {
    setThemeModeState(mode);
    void saveRiderPrefs({ themeMode: mode });
  }, []);

  const isDark =
    themeMode === 'dark' || (themeMode === 'system' && system === 'dark');

  const value = useMemo(
    () => ({
      colors: isDark ? darkColors : lightColors,
      isDark,
      themeMode,
      setThemeMode,
      booting,
    }),
    [isDark, themeMode, setThemeMode, booting],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
