export const isApplicationBillingPriceFreeQuantity = (
  value: unknown,
): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
