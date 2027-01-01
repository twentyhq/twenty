/* @license Enterprise */

import { type ApplicationSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';

export const findIncreasedApplicationPriceIds = ({
  targetApplicationProducts,
  currentApplicationItems,
  updatedApplicationItems,
}: {
  targetApplicationProducts: {
    applicationPriceUniversalIdentifier: TargetApplicationProduct['applicationPriceUniversalIdentifier'];
    billingProduct: Pick<
      TargetApplicationProduct['billingProduct'],
      'stripeProductId'
    >;
  }[];
  currentApplicationItems: Pick<
    ApplicationSubscriptionItem,
    'stripeProductId' | 'quantity'
  >[];
  updatedApplicationItems: Pick<
    ApplicationSubscriptionItem,
    'stripeProductId' | 'quantity'
  >[];
}): string[] =>
  targetApplicationProducts
    .filter(({ billingProduct: { stripeProductId } }) => {
      const currentQuantity =
        currentApplicationItems.find(
          (item) => item.stripeProductId === stripeProductId,
        )?.quantity ?? 0;
      const updatedQuantity =
        updatedApplicationItems.find(
          (item) => item.stripeProductId === stripeProductId,
        )?.quantity ?? 0;

      return updatedQuantity > currentQuantity;
    })
    .map(
      ({ applicationPriceUniversalIdentifier }) =>
        applicationPriceUniversalIdentifier,
    );
