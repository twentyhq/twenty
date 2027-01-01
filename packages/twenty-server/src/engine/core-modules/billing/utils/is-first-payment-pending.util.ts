/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { TRIAL_JUST_ENDED_WINDOW_MS } from 'src/engine/core-modules/billing/constants/trial-just-ended-window-ms.constant';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { type FlatBillingSubscription } from 'src/engine/core-modules/billing/types/flat-billing-subscription.type';

export const isFirstPaymentPending = ({
  status,
  trialEnd,
  nowMs,
}: Pick<FlatBillingSubscription, 'status' | 'trialEnd'> & {
  nowMs: number;
}): boolean => {
  if (
    status === SubscriptionStatus.Trialing ||
    status === SubscriptionStatus.Incomplete
  ) {
    return true;
  }

  // Stripe reports the subscription active until it charges the invoice that follows the trial
  return (
    status === SubscriptionStatus.Active &&
    isDefined(trialEnd) &&
    nowMs - new Date(trialEnd).getTime() < TRIAL_JUST_ENDED_WINDOW_MS
  );
};
