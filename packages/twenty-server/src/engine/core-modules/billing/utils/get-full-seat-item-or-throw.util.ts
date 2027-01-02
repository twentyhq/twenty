/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { type SeatSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';

export const getFullSeatItemOrThrow = (
  seatItems: SeatSubscriptionItem[],
): SeatSubscriptionItem => {
  const fullSeatItem = seatItems.find(
    ({ productKey }) => productKey === BillingProductKey.FULL_SEAT,
  );

  if (!isDefined(fullSeatItem)) {
    throw new BillingException(
      'Subscription has no full seat item',
      BillingExceptionCode.BILLING_SUBSCRIPTION_INVALID,
    );
  }

  return fullSeatItem;
};
