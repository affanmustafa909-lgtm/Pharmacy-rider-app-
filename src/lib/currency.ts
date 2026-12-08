import { useSyncExternalStore } from 'react';

export type CurrencyCode = 'PKR' | 'USD';

export type CurrencyConfig = {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  fractionDigits: number;
  convertsAmounts: false;
  updatedAt: string | null;
};

export type AppCurrency = 'Rs' | '$';

const CATALOG: Record<CurrencyCode, Omit<CurrencyConfig, 'updatedAt'>> = {
  PKR: {
    code: 'PKR',
    symbol: 'Rs.',
    name: 'Pakistani Rupee',
    locale: 'en-PK',
    fractionDigits: 2,
    convertsAmounts: false,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    locale: 'en-US',
    fractionDigits: 2,
    convertsAmounts: false,
  },
};

let current: CurrencyConfig = { ...CATALOG.PKR, updatedAt: null };
const listeners = new Set<() => void>();

export function normalizeCurrencyCode(raw: unknown): CurrencyCode {
  const value = String(raw ?? '')
    .trim()
    .replace(/\.$/, '')
    .toUpperCase();
  if (value === 'USD' || value === '$' || value === 'DOLLAR' || value === 'DOLLARS') return 'USD';
  return 'PKR';
}

export function normalizeCurrency(raw: unknown): AppCurrency {
  return normalizeCurrencyCode(raw) === 'USD' ? '$' : 'Rs';
}

export function buildCurrencyConfig(raw: unknown = 'PKR', updatedAt: string | null = null): CurrencyConfig {
  const code = normalizeCurrencyCode(raw);
  return { ...CATALOG[code], updatedAt };
}

export function setAppCurrency(raw: unknown) {
  const next =
    typeof raw === 'object' && raw && 'code' in (raw as object)
      ? buildCurrencyConfig((raw as CurrencyConfig).code, (raw as CurrencyConfig).updatedAt ?? null)
      : buildCurrencyConfig(raw);
  const changed = next.code !== current.code || next.symbol !== current.symbol;
  current = next;
  if (changed) listeners.forEach((listener) => listener());
}

export function getCurrencyConfig(): CurrencyConfig {
  return current;
}

export function getAppCurrency(): AppCurrency {
  return normalizeCurrency(current.code);
}

export function currencySymbol(codeOrLegacy: unknown = current.code) {
  return buildCurrencyConfig(codeOrLegacy).symbol;
}

export function subscribeCurrency(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCurrencyConfig(): CurrencyConfig {
  return useSyncExternalStore(subscribeCurrency, getCurrencyConfig, getCurrencyConfig);
}

export function formatAppMoney(value: number, codeOrLegacy: unknown = current.code) {
  const config = buildCurrencyConfig(codeOrLegacy);
  const amount = Number(value || 0);
  if (config.code === 'USD') {
    return amount.toLocaleString(config.locale, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: config.fractionDigits,
    });
  }
  return `${config.symbol} ${amount.toLocaleString(config.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: config.fractionDigits,
  })}`;
}
