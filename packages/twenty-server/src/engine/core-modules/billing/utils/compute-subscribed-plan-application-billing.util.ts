/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { SUBSCRIBED_PLAN_METADATA_KEY } from 'src/engine/core-modules/billing/constants/subscribed-plan-metadata-key.constant';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type SubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/types/subscribed-plan-application-billing.type';
import { pickPlanApplicationBillingMetadata } from 'src/engine/core-modules/billing/utils/pick-plan-application-billing-metadata.util';

export const computeSubscribedPlanApplicationBilling = ({
  storedPlanApplicationBilling,
  stripeSubscriptionMetadata,
  baseBillingProduct,
}: {
  storedPlanApplicationBilling: SubscribedPlanApplicationBilling | null;
  stripeSubscriptionMetadata: Record<string, string>;
  baseBillingProduct: Pick<BillingProductEntity, 'metadata'> | undefined;
}): SubscribedPlanApplicationBilling | null => {
  const planKey = baseBillingProduct?.metadata.planKey;

  if (
    !isDefined(baseBillingProduct) ||
    !isDefined(planKey) ||
    storedPlanApplicationBilling?.planKey === planKey
  ) {
    return storedPlanApplicationBilling;
  }

  // The metadata describes the creation, so it is outdated once a plan change has been stored
  const isCreatedWithPlan =
    !isDefined(storedPlanApplicationBilling) &&
    stripeSubscriptionMetadata[SUBSCRIBED_PLAN_METADATA_KEY] === planKey;

  return {
    planKey,
    metadata: pickPlanApplicationBillingMetadata(
      isCreatedWithPlan
        ? stripeSubscriptionMetadata
        : baseBillingProduct.metadata,
    ),
  };
};
