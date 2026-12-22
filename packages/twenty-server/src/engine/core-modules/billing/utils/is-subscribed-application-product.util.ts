/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type ApplicationSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';

export type SubscribedApplicationItem = Pick<
  ApplicationSubscriptionItem,
  | 'stripeProductId'
  | 'applicationUniversalIdentifier'
  | 'applicationPriceUniversalIdentifier'
>;

// A price billed at a plan amount sits on another product than the accepted one, so the product alone cannot tell.
export const isSubscribedApplicationProduct = ({
  applicationItem,
  applicationProduct,
}: {
  applicationItem: SubscribedApplicationItem;
  applicationProduct: {
    applicationUniversalIdentifier: string;
    applicationPriceUniversalIdentifier: string;
    stripeProductId: string;
  };
}): boolean =>
  applicationItem.stripeProductId === applicationProduct.stripeProductId ||
  (isDefined(applicationItem.applicationPriceUniversalIdentifier) &&
    applicationItem.applicationUniversalIdentifier ===
      applicationProduct.applicationUniversalIdentifier &&
    applicationItem.applicationPriceUniversalIdentifier ===
      applicationProduct.applicationPriceUniversalIdentifier);
