import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { setRiderAvailability } from '../lib/api';
import { useAuth } from './AuthContext';

export type AvailabilityMode = 'online' | 'offline' | 'break';

/** Syncs rider availability to backend when authenticated. */
type OnlineState = {
  online: boolean;
  onBreak: boolean;
  mode: AvailabilityMode;
  /** True when rider is online and not on break (availability for assignments). Live GPS is controlled separately by active deliveries. */
  tracking: boolean;
  busy: boolean;
  setOnline: (value: boolean) => void;
  setOnBreak: (value: boolean) => void;
  setMode: (mode: AvailabilityMode) => void;
};

const OnlineContext = createContext<OnlineState | null>(null);

function modeFromFlags(online: boolean, onBreak: boolean): AvailabilityMode {
  if (!online) return 'offline';
  if (onBreak) return 'break';
  return 'online';
}

export function OnlineProvider({ children }: { children: React.ReactNode }) {
  const { authed, rider } = useAuth();
  const [online, setOnlineState] = useState(true);
  const [onBreak, setOnBreakState] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!authed) return;
    if (typeof rider?.isOnline === 'boolean') setOnlineState(rider.isOnline);
    if (typeof rider?.onBreak === 'boolean') setOnBreakState(rider.onBreak);
  }, [authed, rider?.isOnline, rider?.onBreak]);

  const apply = useCallback(
    async (patch: { online?: boolean; onBreak?: boolean }) => {
      if (!authed) {
        if (patch.online !== undefined) setOnlineState(patch.online);
        if (patch.onBreak !== undefined) setOnBreakState(patch.onBreak);
        return;
      }
      setBusy(true);
      try {
        const confirmed = await setRiderAvailability(patch);
        setOnlineState(confirmed.online);
        setOnBreakState(confirmed.onBreak);
      } catch {
        /* optimistic local state already applied; profile refresh reconciles */
      } finally {
        setBusy(false);
      }
    },
    [authed],
  );

  const setOnline = useCallback(
    (value: boolean) => {
      setOnlineState(value);
      if (!value) setOnBreakState(false);
      void apply({ online: value });
    },
    [apply],
  );

  const setOnBreak = useCallback(
    (value: boolean) => {
      setOnBreakState(value);
      if (value) setOnlineState(true);
      void apply({ onBreak: value });
    },
    [apply],
  );

  const setMode = useCallback(
    (mode: AvailabilityMode) => {
      if (mode === 'offline') {
        setOnlineState(false);
        setOnBreakState(false);
        void apply({ online: false });
        return;
      }
      if (mode === 'break') {
        setOnlineState(true);
        setOnBreakState(true);
        void apply({ onBreak: true });
        return;
      }
      setOnlineState(true);
      setOnBreakState(false);
      void apply({ online: true, onBreak: false });
    },
    [apply],
  );

  const mode = modeFromFlags(online, onBreak);
  const tracking = online && !onBreak;

  const value = useMemo(
    () => ({
      online,
      onBreak,
      mode,
      tracking,
      busy,
      setOnline,
      setOnBreak,
      setMode,
    }),
    [online, onBreak, mode, tracking, busy, setOnline, setOnBreak, setMode],
  );

  return <OnlineContext.Provider value={value}>{children}</OnlineContext.Provider>;
}

export function useOnline() {
  const ctx = useContext(OnlineContext);
  if (!ctx) throw new Error('useOnline must be used inside OnlineProvider');
  return ctx;
}
