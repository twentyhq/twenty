import { getCreditAvailability } from 'twenty-sdk/billing';

import { FAILURE_REASON_BY_CREDIT_UNAVAILABLE_REASON } from 'src/logic-functions/constants/failure-reason-by-credit-unavailable-reason';
import { hasFreeCallRecordingMinutesLeft } from 'src/logic-functions/data/has-free-call-recording-minutes-left.util';

export const getCreditsUnavailableFailureReason = async (): Promise<
  string | undefined
> => {
  const creditAvailability = await getCreditAvailability();

  if (creditAvailability.hasAvailableCredits) {
    return undefined;
  }

  if (
    creditAvailability.reason === 'no-credits' &&
    (await hasFreeCallRecordingMinutesLeft())
  ) {
    return undefined;
  }

  return FAILURE_REASON_BY_CREDIT_UNAVAILABLE_REASON[creditAvailability.reason];
};
