/* @license Enterprise */

import { isFullSeatSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-full-seat-subscription-item.util';

export const getSubscriptionPlanProduct = <
  TItem extends Parameters<typeof isFullSeatSubscriptionItem>[0],
>(
  billingSubscriptionItems: TItem[],
): TItem['billingProduct'] | undefined =>
  billingSubscriptionItems.find(isFullSeatSubscriptionItem)?.billingProduct;
