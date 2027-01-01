export const convertApplicationBillingPriceAmountToCents = (
  amount: string,
): number => Math.round(Number(amount) * 100);
