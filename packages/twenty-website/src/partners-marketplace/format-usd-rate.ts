const RATE_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export const formatUsdRate = (usd: number | null): string | null => {
  if (usd === null || Number.isNaN(usd)) return null;
  return RATE_FORMATTER.format(usd);
};
