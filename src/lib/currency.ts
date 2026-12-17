
export const CURRENCIES = [
  { code: "USD", name: "US Dollar", flag: "🇺🇸", locale: "en-US" },
  { code: "INR", name: "Indian Rupee", flag: "🇮🇳", locale: "en-IN" },
  { code: "EUR", name: "Euro", flag: "🇪🇺", locale: "en-IE" },
  { code: "GBP", name: "British Pound", flag: "🇬🇧", locale: "en-GB" },
  { code: "AED", name: "UAE Dirham", flag: "🇦🇪", locale: "en-AE" },
  { code: "CAD", name: "Canadian Dollar", flag: "🇨🇦", locale: "en-CA" },
  { code: "AUD", name: "Australian Dollar", flag: "🇦🇺", locale: "en-AU" },
  { code: "JPY", name: "Japanese Yen", flag: "🇯🇵", locale: "ja-JP" },
  { code: "CNY", name: "Chinese Yuan", flag: "🇨🇳", locale: "zh-CN" },
  { code: "CHF", name: "Swiss Franc", flag: "🇨🇭", locale: "de-CH" },
  { code: "SGD", name: "Singapore Dollar", flag: "🇸🇬", locale: "en-SG" },
  { code: "SAR", name: "Saudi Riyal", flag: "🇸🇦", locale: "en-SA" },
  { code: "HKD", name: "Hong Kong Dollar", flag: "🇭🇰", locale: "en-HK" },
  { code: "KRW", name: "South Korean Won", flag: "🇰🇷", locale: "ko-KR" },
  { code: "NZD", name: "New Zealand Dollar", flag: "🇳🇿", locale: "en-NZ" },
] as const;

// ==========================================
// TYPES
// ==========================================

export type CurrencyCode =
  (typeof CURRENCIES)[number]["code"];

export type ExchangeRates = Partial<
  Record<CurrencyCode, number>
>;

export type CurrencyResponse = {
  base: "USD";
  rates: ExchangeRates;
  updatedAt: string | null;
  source: string;
  fallback: boolean;
};

// ==========================================
// DEFAULT CURRENCY
// ==========================================

export const DEFAULT_CURRENCY: CurrencyCode = "USD";

export const DEFAULT_RATES: ExchangeRates = {
  USD: 1,
};

// ==========================================
// VALIDATE CURRENCY
// ==========================================

export function isCurrencyCode(
  value: string
): value is CurrencyCode {
  return CURRENCIES.some(
    (currency) => currency.code === value
  );
}

// ==========================================
// CONVERT USD TO SELECTED CURRENCY
// ==========================================

export function convertCurrency(
  amount: number,
  currency: CurrencyCode,
  rates: ExchangeRates
): number | null {
  const rate = rates[currency];

  if (
    !Number.isFinite(amount) ||
    typeof rate !== "number" ||
    !Number.isFinite(rate) ||
    rate <= 0
  ) {
    return null;
  }

  return amount * rate;
}

// ==========================================
// FORMAT CURRENCY
// ==========================================

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = "USD",
  rates: ExchangeRates = DEFAULT_RATES
): string {
  const converted = convertCurrency(
    amount,
    currency,
    rates
  );

  const selected = CURRENCIES.find(
    (item) => item.code === currency
  );

  if (converted === null) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(amount) + " USD";
  }

  return new Intl.NumberFormat(
    selected?.locale ?? "en-US",
    {
      style: "currency",
      currency,
      currencyDisplay: "symbol",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  ).format(converted);
}
