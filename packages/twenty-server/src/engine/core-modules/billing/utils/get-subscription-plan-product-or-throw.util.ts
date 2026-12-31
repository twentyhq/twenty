/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { type BillingProductEntity } from 'src/engine/core-modules/billing/entities/billing-product.entity';
import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { getSubscriptionPlanProduct } from 'src/engine/core-modules/billing/utils/get-subscription-plan-product.util';

export const getSubscriptionPlanProductOrThrow = ({
  billingSubscriptionItems,
}: Pick<
  BillingSubscriptionEntity,
  'billingSubscriptionItems'
>): BillingProductEntity => {
  const planProduct = getSubscriptionPlanProduct(billingSubscriptionItems);

  if (!isDefined(planProduct)) {
    throw new BillingException(
      'Subscription has no plan product',
      BillingExceptionCode.BILLING_SUBSCRIPTION_INVALID,
    );
  }

  return planProduct;
};
