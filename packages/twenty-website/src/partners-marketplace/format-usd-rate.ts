const RATE_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

// Full USD ($140, $25,000), on the profile and on the cards. A null amount
// returns null so the caller drops the row.
export const formatUsdRate = (usd: number | null): string | null => {
  if (usd === null || Number.isNaN(usd)) return null;
  return RATE_FORMATTER.format(usd);
};
