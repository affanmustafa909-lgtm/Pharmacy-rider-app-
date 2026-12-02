import React, { createContext, useContext, useMemo, useState } from 'react';

/** Local online flag controls GPS pings — no backend availability API exists. */
type OnlineState = {
  online: boolean;
  setOnline: (value: boolean) => void;
};

const OnlineContext = createContext<OnlineState | null>(null);

export function OnlineProvider({ children }: { children: React.ReactNode }) {
  const [online, setOnline] = useState(true);
  const value = useMemo(() => ({ online, setOnline }), [online]);
  return <OnlineContext.Provider value={value}>{children}</OnlineContext.Provider>;
}

export function useOnline() {
  const ctx = useContext(OnlineContext);
  if (!ctx) throw new Error('useOnline must be used inside OnlineProvider');
  return ctx;
}
