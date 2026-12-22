import { isNull, isUndefined } from '@sniptt/guards';
import { type BillingSubscriptionSummary } from 'twenty-sdk/billing';

import { FREE_CALL_RECORDING_MINUTES_KEY_PREFIX } from 'src/logic-functions/constants/free-call-recording-minutes-key-prefix';
import { FREE_CALL_RECORDING_MINUTES_PER_SEAT_BY_PLAN_KEY } from 'src/logic-functions/constants/free-call-recording-minutes-per-seat-by-plan-key';
import { FREE_CALL_RECORDING_TRIAL_MINUTES } from 'src/logic-functions/constants/free-call-recording-trial-minutes';
import { type FreeCallRecordingAllowance } from 'src/logic-functions/types/free-call-recording-allowance.type';

export const getFreeCallRecordingAllowance = ({
  subscription,
  now,
}: {
  subscription: Pick<
    BillingSubscriptionSummary,
    'isTrialing' | 'planKey' | 'seats'
  > | null;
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

  const freeMinutesPerSeat = isNull(subscription.planKey)
    ? undefined
    : FREE_CALL_RECORDING_MINUTES_PER_SEAT_BY_PLAN_KEY[subscription.planKey];

  if (isUndefined(freeMinutesPerSeat) || subscription.seats <= 0) {
    return undefined;
  }

  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  );
  const nextMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
  );

  return {
    freeMinutes: freeMinutesPerSeat * subscription.seats,
    usedMinutesKey: `${FREE_CALL_RECORDING_MINUTES_KEY_PREFIX}:${monthStart.toISOString().slice(0, 7)}`,
    resetsAt: nextMonthStart.toISOString(),
  };
};
