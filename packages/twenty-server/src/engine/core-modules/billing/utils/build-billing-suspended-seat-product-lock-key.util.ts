/* @license Enterprise */

export const buildBillingSuspendedSeatProductLockKey = (
  stripeProductId: string,
): string => `billing-suspended-seat-product:${stripeProductId}`;
