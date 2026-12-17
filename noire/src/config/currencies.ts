/**
 * Currencies offered in Admin → Settings. All use two decimal places, which is
 * what the pricing engine, admin forms and Stripe line items assume.
 */
export const CURRENCIES = [
  { code: "EUR", label: "Euro" }, { code: "USD", label: "US dollar" }, { code: "GBP", label: "British pound" },
  { code: "CHF", label: "Swiss franc" }, { code: "CAD", label: "Canadian dollar" }, { code: "AUD", label: "Australian dollar" },
  { code: "NZD", label: "New Zealand dollar" }, { code: "SEK", label: "Swedish krona" }, { code: "DKK", label: "Danish krone" },
  { code: "NOK", label: "Norwegian krone" }, { code: "PLN", label: "Polish złoty" }, { code: "AED", label: "UAE dirham" },
  { code: "SAR", label: "Saudi riyal" }, { code: "MAD", label: "Moroccan dirham" }, { code: "ZAR", label: "South African rand" },
  { code: "NGN", label: "Nigerian naira" }, { code: "INR", label: "Indian rupee" }, { code: "SGD", label: "Singapore dollar" },
  { code: "HKD", label: "Hong Kong dollar" }, { code: "MXN", label: "Mexican peso" }, { code: "BRL", label: "Brazilian real" },
] as const;
