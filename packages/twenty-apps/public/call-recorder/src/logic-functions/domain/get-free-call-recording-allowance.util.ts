import { isNull } from '@sniptt/guards';
import { type BillingSubscription } from 'twenty-sdk/billing';

import { FREE_CALL_RECORDING_MINUTES_KEY_PREFIX } from 'src/logic-functions/constants/free-call-recording-minutes-key-prefix';
import { FREE_CALL_RECORDING_MINUTES_PER_SEAT } from 'src/logic-functions/constants/free-call-recording-minutes-per-seat';
import { FREE_CALL_RECORDING_PLAN_KEY } from 'src/logic-functions/constants/free-call-recording-plan-key';
import { FREE_CALL_RECORDING_TRIAL_MINUTES } from 'src/logic-functions/constants/free-call-recording-trial-minutes';
import { type FreeCallRecordingAllowance } from 'src/logic-functions/types/free-call-recording-allowance.type';

// One pot for the whole workspace: per billing period on the plan, once for the whole trial
export const getFreeCallRecordingAllowance = (
  subscription: BillingSubscription | null,
): FreeCallRecordingAllowance | undefined => {
  if (isNull(subscription)) {
    return undefined;
  }

  if (subscription.isTrialing) {
    return {
      freeMinutes: FREE_CALL_RECORDING_TRIAL_MINUTES,
      usedMinutesKey: `${FREE_CALL_RECORDING_MINUTES_KEY_PREFIX}:trial`,
      resetsAt: undefined,
    };
  }

  const hasBilledSeats =
    Number.isFinite(subscription.seats) && subscription.seats > 0;

  if (
    subscription.planKey !== FREE_CALL_RECORDING_PLAN_KEY ||
    !hasBilledSeats
  ) {
    return undefined;
  }

  return {
    freeMinutes: FREE_CALL_RECORDING_MINUTES_PER_SEAT * subscription.seats,
    usedMinutesKey: `${FREE_CALL_RECORDING_MINUTES_KEY_PREFIX}:${subscription.currentPeriodStart}`,
    resetsAt: subscription.currentPeriodEnd,
  };
};
