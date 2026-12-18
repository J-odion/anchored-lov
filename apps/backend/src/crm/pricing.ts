export const DEFAULT_EXCHANGE_RATE = 1500;

// Authoritative NGN prices per service/package (USD displayed dynamically via usdToNgnRate)
export const SERVICE_PRICES_NGN: Record<string, number> = {
  'Individual Counseling': 100000,
  'Individual Counseling (6-session package)': 540000,
  'Individual Counseling (12-session healing journey)': 1000000,

  'Premarital Counseling': 120000,
  'Premarital Counseling (4-session package)': 440000,
  'Premarital Counseling (8-session package)': 840000,

  'Newlywed Marriage Foundation Counseling': 130000,
  'Newlywed Marriage Foundation (4-session package)': 480000,
  'Newlywed Marriage Foundation (8-session package)': 920000,

  'Marriage & Couples Counseling': 150000,
  'Marriage & Couples (6-session package)': 825000,
  'Marriage & Couples (12-session Relationship Renewal)': 1500000,

  'Family Life Counseling': 200000,
  'Family Life (6-session package)': 1100000,
  'Family Life (12-session Family Harmony)': 2000000,

  'Faith & Life Counseling': 100000,
  'Faith & Life Coaching': 100000, // backward-compatible alias
  'Online Counseling': 100000,
};

export function getExpectedAmountKobo(
  service: string,
  _exchangeRate = DEFAULT_EXCHANGE_RATE,
): number | null {
  const ngn = SERVICE_PRICES_NGN[service];
  if (ngn === undefined) return null;
  return Math.round(ngn * 100);
}
