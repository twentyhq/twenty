// Nine digits keep the value within a GraphQL Int
const FREE_QUANTITY_PATTERN = /^\d{0,9}$/;

export const isValidApplicationBillingPriceFreeQuantity = (
  freeQuantity: string,
): boolean => FREE_QUANTITY_PATTERN.test(freeQuantity);
