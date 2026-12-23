/* @license Enterprise */

import { isNonEmptyArray } from 'twenty-shared/utils';

import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { type ApplicationSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { type PlanTargetApplicationProduct } from 'src/engine/core-modules/billing/types/plan-target-application-product.type';
import { buildApplicationItemsForInterval } from 'src/engine/core-modules/billing/utils/build-application-items-for-interval.util';
import { computeBillableApplicationProducts } from 'src/engine/core-modules/billing/utils/compute-billable-application-products.util';
import { parsePlanApplicationBillingOrThrow } from 'src/engine/core-modules/billing/utils/parse-plan-application-billing-or-throw.util';

export const buildBillableApplicationItems = ({
  targetApplicationProducts,
  workspaceMemberCount,
  baseBillingProduct,
  interval,
}: {
  targetApplicationProducts: Pick<
    PlanTargetApplicationProduct,
    | 'applicationUniversalIdentifier'
    | 'applicationPriceUniversalIdentifier'
    | 'billingProduct'
    | 'quantity'
  >[];
  workspaceMemberCount: number;
  baseBillingProduct: Pick<
    BillingProductEntity,
    'stripeProductId' | 'metadata'
  >;
  interval: SubscriptionInterval;
}): ApplicationSubscriptionItem[] => {
  if (!isNonEmptyArray(targetApplicationProducts)) {
    return [];
  }

  return buildApplicationItemsForInterval({
    targetApplicationProducts: computeBillableApplicationProducts({
      targetApplicationProducts,
      workspaceMemberCount,
      planApplicationBillingByApplicationUniversalIdentifier:
        parsePlanApplicationBillingOrThrow(baseBillingProduct),
    }),
    interval,
  });
};
