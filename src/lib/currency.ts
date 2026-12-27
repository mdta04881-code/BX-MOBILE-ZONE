import type { CurrencyCode } from '../types/marketplace.ts';

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; label: string; rateFromBdt: number }
> = {
  BDT: { symbol: '৳', label: 'BDT', rateFromBdt: 1 },
  USD: { symbol: '$', label: 'USD', rateFromBdt: 0.0083 },
  EUR: { symbol: '€', label: 'EUR', rateFromBdt: 0.0077 },
  GBP: { symbol: '£', label: 'GBP', rateFromBdt: 0.0066 },
  INR: { symbol: '₹', label: 'INR', rateFromBdt: 0.7 },
  AED: { symbol: 'د.إ', label: 'AED', rateFromBdt: 0.0306 },
};

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'AED'];

export function convertFromBdt(amountBdt: number, currency: CurrencyCode): number {
  const rate = CURRENCY_CONFIG[currency]?.rateFromBdt ?? 1;
  const converted = amountBdt * rate;
  return currency === 'BDT' ? Math.round(converted) : Math.round(converted * 100) / 100;
}

export function formatMoney(amountBdt: number, currency: CurrencyCode): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.BDT;
  const val = convertFromBdt(amountBdt, currency);
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: currency === 'BDT' ? 0 : 2,
    maximumFractionDigits: currency === 'BDT' ? 0 : 2,
  }).format(val);
  return `${cfg.symbol}${formatted}`;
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
