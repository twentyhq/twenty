/* @license Enterprise */

export type ApplicationSubscriptionItem = {
  // Absent on a product created before the catalog recorded them
  applicationUniversalIdentifier?: string;
  applicationPriceUniversalIdentifier?: string;
  stripeProductId: string;
  stripePriceId: string;
  quantity: number;
};

export type SubscriptionStripePrices = {
  baseProductPriceId: string;
  seats: number;
  resourceCreditPriceId: string;
  applicationItems: ApplicationSubscriptionItem[];
};
