/* @license Enterprise */

import { type SeatProductKey } from 'src/engine/core-modules/billing/types/seat-product-key.type';

export type ApplicationSubscriptionItem = {
  stripeProductId: string;
  stripePriceId: string;
  quantity: number;
};

export type SeatSubscriptionItem = {
  productKey: SeatProductKey;
  stripePriceId: string;
  quantity: number;
};

export type SubscriptionStripePrices = {
  seatItems: SeatSubscriptionItem[];
  resourceCreditPriceId: string;
  applicationItems: ApplicationSubscriptionItem[];
};
