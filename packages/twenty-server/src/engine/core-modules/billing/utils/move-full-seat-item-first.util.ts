/* @license Enterprise */

import { type BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { isBaseProductSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-base-product-subscription-item.util';

export const moveFullSeatItemFirst = <
  TItem extends Pick<BillingSubscriptionItemEntity, 'billingProduct'>,
>(
  billingSubscriptionItems: TItem[],
): TItem[] => [
  ...billingSubscriptionItems.filter(isBaseProductSubscriptionItem),
  ...billingSubscriptionItems.filter(
    (item) => !isBaseProductSubscriptionItem(item),
  ),
];
