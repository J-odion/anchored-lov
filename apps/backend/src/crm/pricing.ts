export const DEFAULT_EXCHANGE_RATE = 1500;

export const SERVICE_PRICES_USD: Record<string, number> = {
  'Individual Counseling': 50,
  'Individual Counseling (6-session package)': 270,
  'Individual Counseling (12-session healing journey)': 500,
  'Premarital Counseling': 30,
  'Premarital Counseling (4-session package)': 100,
  'Premarital Counseling (8-session package)': 200,
  'Marriage & Couples Counseling': 100,
  'Marriage & Couples (6-session package)': 550,
  'Marriage & Couples (12-session Relationship Renewal)': 1000,
  'Family Life Counseling': 150,
  'Family Life (6-session package)': 800,
  'Family Life (12-session Family Harmony)': 1500,
  'Faith & Life Coaching': 50,
  'Online Counseling': 30,
};

export function getExpectedAmountKobo(
  service: string,
  exchangeRate = DEFAULT_EXCHANGE_RATE,
): number | null {
  const usd = SERVICE_PRICES_USD[service];
  if (usd === undefined) return null;
  return Math.round(usd * exchangeRate * 100);
}
