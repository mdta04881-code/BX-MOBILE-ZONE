import type { CurrencyCode, SiteSettingsRecord } from '../types/marketplace.ts';

export const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; label: string; locale: string }> = {
  BDT: { symbol: '৳', label: 'BDT (৳)', locale: 'en-BD' },
  USD: { symbol: '$', label: 'USD ($)', locale: 'en-US' },
  EUR: { symbol: '€', label: 'EUR (€)', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'GBP (£)', locale: 'en-GB' },
  INR: { symbol: '₹', label: 'INR (₹)', locale: 'en-IN' },
  AED: { symbol: 'د.إ', label: 'AED (د.إ)', locale: 'en-AE' },
};

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'AED'];

/**
 * Formats an amount honestly without inventing exchange rates.
 * If the Super Admin has explicitly enabled verified exchange rates in siteSettings,
 * that configured rate is used; otherwise amounts are displayed in base BDT.
 */
export function convertFromBdt(
  amountBdt: number,
  currency: CurrencyCode,
  settings?: SiteSettingsRecord | null,
): { amount: number; displayCurrency: CurrencyCode; isConverted: boolean } {
  if (currency === 'BDT') {
    return { amount: Math.round(amountBdt), displayCurrency: 'BDT', isConverted: false };
  }
  const configuredRate = settings?.enableExchangeConversion
    ? settings.verifiedRatesFromBdt?.[currency]
    : undefined;
  if (typeof configuredRate === 'number' && configuredRate > 0) {
    return {
      amount: Math.round(amountBdt * configuredRate * 100) / 100,
      displayCurrency: currency,
      isConverted: true,
    };
  }
  return { amount: Math.round(amountBdt), displayCurrency: 'BDT', isConverted: false };
}

export function formatMoney(
  amountBdt: number,
  currency: CurrencyCode = 'BDT',
  settings?: SiteSettingsRecord | null,
): string {
  const { amount, displayCurrency } = convertFromBdt(amountBdt, currency, settings);
  const cfg = CURRENCY_CONFIG[displayCurrency] ?? CURRENCY_CONFIG.BDT;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: displayCurrency === 'BDT' ? 0 : 2,
    maximumFractionDigits: displayCurrency === 'BDT' ? 0 : 2,
  }).format(amount);
  return `${cfg.symbol}${formatted}`;
}

export function formatCurrencyRaw(amount: number, currency: CurrencyCode = 'BDT'): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.BDT;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: currency === 'BDT' ? 0 : 2,
    maximumFractionDigits: currency === 'BDT' ? 0 : 2,
  }).format(amount);
  return `${cfg.symbol}${formatted}`;
}

export function formatDateLocalized(
  dateInput: Date | string | number | { toDate?: () => Date } | undefined,
  lang: 'en' | 'bn' = 'en',
): string {
  if (!dateInput) return '—';
  let date: Date;
  if (typeof dateInput === 'object') {
    if ('toDate' in dateInput && typeof dateInput.toDate === 'function') {
      date = dateInput.toDate();
    } else if (dateInput instanceof Date) {
      date = dateInput;
    } else {
      return '—';
    }
  } else {
    date = new Date(dateInput);
  }
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export const SUPPORTED_COUNTRIES = [
  { code: 'BD', name: 'Bangladesh', dialCode: '+880' },
  { code: 'US', name: 'United States', dialCode: '+1' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { code: 'IN', name: 'India', dialCode: '+91' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971' },
  { code: 'SG', name: 'Singapore', dialCode: '+65' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966' },
  { code: 'CA', name: 'Canada', dialCode: '+1' },
  { code: 'AU', name: 'Australia', dialCode: '+61' },
  { code: 'DE', name: 'Germany', dialCode: '+49' },
] as const;
