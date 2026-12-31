/* @license Enterprise */

import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { isFullSeatSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-full-seat-subscription-item.util';

export const getCurrentPeriodMaxSeats = ({
  currentPeriodMaxSeats,
  billingSubscriptionItems,
}: Pick<
  BillingSubscriptionEntity,
  'currentPeriodMaxSeats' | 'billingSubscriptionItems'
>): number =>
  Math.max(
    currentPeriodMaxSeats ?? 0,
    billingSubscriptionItems.find(isFullSeatSubscriptionItem)?.quantity ?? 0,
  );
