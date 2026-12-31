/* @license Enterprise */

export const buildSuspendedSeatStripeProductId = (
  fullSeatStripeProductId: string,
): string => `suspended_seat_${fullSeatStripeProductId}`;
