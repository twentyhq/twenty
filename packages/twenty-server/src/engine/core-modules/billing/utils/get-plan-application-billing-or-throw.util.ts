/* @license Enterprise */

import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type PlanApplicationBilling } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { type SubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/types/subscribed-plan-application-billing.type';
import { parsePlanApplicationBillingOrThrow } from 'src/engine/core-modules/billing/utils/parse-plan-application-billing-or-throw.util';

export const getPlanApplicationBillingOrThrow = ({
  subscribedPlanApplicationBilling,
  baseBillingProduct,
}: {
  subscribedPlanApplicationBilling: SubscribedPlanApplicationBilling | null;
  baseBillingProduct: Pick<
    BillingProductEntity,
    'stripeProductId' | 'metadata'
  >;
}): Map<string, PlanApplicationBilling> => {
  const isSubscribedPlan =
    subscribedPlanApplicationBilling?.planKey ===
    baseBillingProduct.metadata.planKey;

  return parsePlanApplicationBillingOrThrow({
    stripeProductId: baseBillingProduct.stripeProductId,
    metadata:
      (isSubscribedPlan
        ? subscribedPlanApplicationBilling?.metadata
        : undefined) ?? baseBillingProduct.metadata,
  });
};
