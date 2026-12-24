/* @license Enterprise */

import { isNonEmptyArray } from 'twenty-shared/utils';

import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { type ApplicationSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { type SubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/types/subscribed-plan-application-billing.type';
import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';
import { buildApplicationItemsForInterval } from 'src/engine/core-modules/billing/utils/build-application-items-for-interval.util';
import { computeBillableApplicationProducts } from 'src/engine/core-modules/billing/utils/compute-billable-application-products.util';
import { getPlanApplicationBillingOrThrow } from 'src/engine/core-modules/billing/utils/get-plan-application-billing-or-throw.util';

export const buildBillableApplicationItems = ({
  targetApplicationProducts,
  workspaceMemberCount,
  subscribedPlanApplicationBilling,
  baseBillingProduct,
  interval,
}: {
  targetApplicationProducts: TargetApplicationProduct[];
  workspaceMemberCount: number;
  subscribedPlanApplicationBilling: SubscribedPlanApplicationBilling | null;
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
        getPlanApplicationBillingOrThrow({
          subscribedPlanApplicationBilling,
          baseBillingProduct,
        }),
    }),
    interval,
  });
};
