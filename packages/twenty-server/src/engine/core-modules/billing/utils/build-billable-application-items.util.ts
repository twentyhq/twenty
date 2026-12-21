/* @license Enterprise */

import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { type ApplicationSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';
import { buildApplicationItemsForInterval } from 'src/engine/core-modules/billing/utils/build-application-items-for-interval.util';
import { computeBillableApplicationProducts } from 'src/engine/core-modules/billing/utils/compute-billable-application-products.util';
import { parseIncludedApplicationPricesPerSeatOrThrow } from 'src/engine/core-modules/billing/utils/parse-included-application-prices-per-seat-or-throw.util';

export const buildBillableApplicationItems = ({
  targetApplicationProducts,
  seats,
  baseBillingProduct,
  interval,
}: {
  targetApplicationProducts: TargetApplicationProduct[];
  seats: number;
  baseBillingProduct: Pick<
    BillingProductEntity,
    'stripeProductId' | 'metadata'
  >;
  interval: SubscriptionInterval;
}): ApplicationSubscriptionItem[] =>
  buildApplicationItemsForInterval({
    targetApplicationProducts: computeBillableApplicationProducts({
      targetApplicationProducts,
      seats,
      includedApplicationPricesPerSeat:
        parseIncludedApplicationPricesPerSeatOrThrow(baseBillingProduct),
    }),
    interval,
  });
