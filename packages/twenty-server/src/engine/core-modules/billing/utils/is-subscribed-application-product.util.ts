/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type ApplicationSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';

// A price billed at a plan amount sits on another product than the accepted one, so the product alone cannot tell.
export const isSubscribedApplicationProduct = ({
  applicationItem,
  targetApplicationProduct,
}: {
  applicationItem: Pick<
    ApplicationSubscriptionItem,
    | 'stripeProductId'
    | 'applicationUniversalIdentifier'
    | 'applicationPriceUniversalIdentifier'
  >;
  targetApplicationProduct: Pick<
    TargetApplicationProduct,
    | 'applicationUniversalIdentifier'
    | 'applicationPriceUniversalIdentifier'
    | 'billingProduct'
  >;
}): boolean =>
  applicationItem.stripeProductId ===
    targetApplicationProduct.billingProduct.stripeProductId ||
  (isDefined(applicationItem.applicationPriceUniversalIdentifier) &&
    applicationItem.applicationUniversalIdentifier ===
      targetApplicationProduct.applicationUniversalIdentifier &&
    applicationItem.applicationPriceUniversalIdentifier ===
      targetApplicationProduct.applicationPriceUniversalIdentifier);
