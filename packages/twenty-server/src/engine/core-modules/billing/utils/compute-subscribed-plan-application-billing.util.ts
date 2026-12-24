/* @license Enterprise */

import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX } from 'src/engine/core-modules/billing/constants/plan-application-billing-metadata-key-prefix.constant';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type SubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/types/subscribed-plan-application-billing.type';

export const computeSubscribedPlanApplicationBilling = ({
  storedPlanApplicationBilling,
  baseBillingProduct,
}: {
  storedPlanApplicationBilling: SubscribedPlanApplicationBilling | null;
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

  return {
    planKey,
    metadata: Object.fromEntries(
      Object.entries(baseBillingProduct.metadata).filter(
        (entry): entry is [string, string] =>
          entry[0].startsWith(PLAN_APPLICATION_BILLING_METADATA_KEY_PREFIX) &&
          isString(entry[1]),
      ),
    ),
  };
};
