/* @license Enterprise */

import { isBaseProductSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-base-product-subscription-item.util';

export const moveFullSeatItemFirst = <
  TItem extends Parameters<typeof isBaseProductSubscriptionItem>[0],
>(
  billingSubscriptionItems: TItem[],
): TItem[] => [
  ...billingSubscriptionItems.filter(isBaseProductSubscriptionItem),
  ...billingSubscriptionItems.filter(
    (item) => !isBaseProductSubscriptionItem(item),
  ),
];
