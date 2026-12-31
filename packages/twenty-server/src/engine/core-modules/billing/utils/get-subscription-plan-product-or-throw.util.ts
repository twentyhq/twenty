/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { getSubscriptionPlanProduct } from 'src/engine/core-modules/billing/utils/get-subscription-plan-product.util';
import { type isFullSeatSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-full-seat-subscription-item.util';

export const getSubscriptionPlanProductOrThrow = <
  TItem extends Parameters<typeof isFullSeatSubscriptionItem>[0],
>({
  billingSubscriptionItems,
}: {
  billingSubscriptionItems: TItem[];
}): NonNullable<TItem['billingProduct']> => {
  const planProduct = getSubscriptionPlanProduct(billingSubscriptionItems);

  if (!isDefined(planProduct)) {
    throw new BillingException(
      'Subscription has no plan product',
      BillingExceptionCode.BILLING_SUBSCRIPTION_INVALID,
    );
  }

  return planProduct;
};
