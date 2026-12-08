import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState } from 'react-native';

import {
  clearRiderSession,
  formatLoginError,
  isAuthDenial,
  isTransportFailure,
  loadRiderMe,
  loadSystemCurrency,
  loginRider,
  restoreRiderSession,
  setRiderAvailability,
} from '../lib/api';
import { setAppCurrency } from '../lib/currency';
import {
  bootstrapRiderPush,
  unregisterPushTokenOnLogout,
} from '../lib/pushNotifications';
import type { AuthUser, RiderProfile } from '../types';

type AuthState = {
  booting: boolean;
  authed: boolean;
  user: AuthUser | null;
  rider: RiderProfile | null;
  error: string;
  signIn: (email: string, password: string, persist?: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [booting, setBooting] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [rider, setRider] = useState<RiderProfile | null>(null);
  const [error, setError] = useState('');

  const refreshProfile = useCallback(async () => {
    const profile = await loadRiderMe();
    setRider(profile);
    setUser((prev) =>
      prev
        ? {
            ...prev,
            name: profile.name,
            email: profile.email || prev.email,
            phone: profile.phone,
            storeId: profile.storeId,
          }
        : {
            id: profile.id,
            name: profile.name,
            email: profile.email || '',
            phone: profile.phone,
            role: 'RIDER',
            storeId: profile.storeId,
          },
    );
  }, []);

  useEffect(() => {
    const refresh = () =>
      loadSystemCurrency()
        .then((currency) => setAppCurrency(currency))
        .catch(() => undefined);
    void refresh();
    const interval = setInterval(() => {
      void refresh();
    }, 15_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const restored = await restoreRiderSession();
        if (!restored || cancelled) {
          if (!cancelled) setBooting(false);
          return;
        }
        const profile = await loadRiderMe();
        if (cancelled) return;
        setRider(profile);
        setUser({
          id: profile.id,
          name: profile.name,
          email: profile.email || '',
          phone: profile.phone,
          role: 'RIDER',
          storeId: profile.storeId,
        });
        setAuthed(true);
        void bootstrapRiderPush().catch(() => undefined);
      } catch (error: unknown) {
        if (cancelled) return;
        if (isAuthDenial(error)) {
          await clearRiderSession();
          setAuthed(false);
          setUser(null);
          setRider(null);
          setError(formatLoginError(error));
        } else if (isTransportFailure(error)) {
          // Keep Keychain; show signed-out gate until connectivity returns.
          setAuthed(false);
          setUser(null);
          setRider(null);
          setError('Could not reach the server. Your session was kept — try again shortly.');
        } else {
          // Unknown profile error: do not wipe Keychain unless clearly unauthorized.
          setAuthed(false);
          setUser(null);
          setRider(null);
          setError(error instanceof Error ? error.message : 'Could not restore session');
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string, persist = true) => {
    setError('');
    try {
      const payload = await loginRider(email, password, persist);
      const profile = await loadRiderMe();
      setUser(payload.user);
      setRider(profile);
      setAuthed(true);
      void bootstrapRiderPush().catch(() => undefined);
    } catch (error: unknown) {
      const message = formatLoginError(error);
      setError(message);
      throw Object.assign(error instanceof Error ? error : new Error(message), {
        message,
      });
    }
  }, []);

  const signOut = useCallback(async () => {
    // Mark offline before clearing the token so checkout auto-assign stops selecting this rider.
    await setRiderAvailability({ online: false, onBreak: false }).catch(() => undefined);
    await unregisterPushTokenOnLogout().catch(() => undefined);
    await clearRiderSession();
    setAuthed(false);
    setUser(null);
    setRider(null);
    setError('');
  }, []);

  const value = useMemo(
    () => ({
      booting,
      authed,
      user,
      rider,
      error,
      signIn,
      signOut,
      refreshProfile,
    }),
    [booting, authed, user, rider, error, signIn, signOut, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
