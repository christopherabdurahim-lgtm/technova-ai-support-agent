/** All amounts are stored as integers in minor units (cents). */
export function formatMoney(minor: number, currency = "EUR", locale = "en-IE") {
  const digits = zeroDecimalCurrencies.has(currency.toUpperCase()) ? 0 : 2;
  const value = digits === 0 ? minor : minor / 100;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: value % 1 === 0 ? 0 : digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export const zeroDecimalCurrencies = new Set(["JPY", "KRW", "VND", "CLP", "ISK", "UGX", "XAF", "XOF"]);

export function toMinor(major: number, currency = "EUR") {
  return zeroDecimalCurrencies.has(currency.toUpperCase()) ? Math.round(major) : Math.round(major * 100);
}
export function toMajor(minor: number, currency = "EUR") {
  return zeroDecimalCurrencies.has(currency.toUpperCase()) ? minor : minor / 100;
}
