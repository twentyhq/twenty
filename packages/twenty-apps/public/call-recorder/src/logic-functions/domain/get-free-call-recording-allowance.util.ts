import { isNull } from '@sniptt/guards';
import { type BillingSubscriptionSummary } from 'twenty-sdk/billing';

import { FREE_CALL_RECORDING_MINUTES_KEY_PREFIX } from 'src/logic-functions/constants/free-call-recording-minutes-key-prefix';
import { FREE_CALL_RECORDING_MINUTES_PER_SEAT } from 'src/logic-functions/constants/free-call-recording-minutes-per-seat';
import { FREE_CALL_RECORDING_PLAN_KEY } from 'src/logic-functions/constants/free-call-recording-plan-key';
import { FREE_CALL_RECORDING_TRIAL_MINUTES } from 'src/logic-functions/constants/free-call-recording-trial-minutes';
import { type FreeCallRecordingAllowance } from 'src/logic-functions/types/free-call-recording-allowance.type';

// One pot for the whole workspace: per UTC calendar month on the plan, once for the whole trial
export const getFreeCallRecordingAllowance = ({
  subscription,
  now,
}: {
  subscription: BillingSubscriptionSummary | null;
  now: Date;
}): FreeCallRecordingAllowance | undefined => {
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

  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  );
  const nextMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
  );

  return {
    freeMinutes: FREE_CALL_RECORDING_MINUTES_PER_SEAT * subscription.seats,
    usedMinutesKey: `${FREE_CALL_RECORDING_MINUTES_KEY_PREFIX}:${monthStart.toISOString().slice(0, 7)}`,
    resetsAt: nextMonthStart.toISOString(),
  };
};
