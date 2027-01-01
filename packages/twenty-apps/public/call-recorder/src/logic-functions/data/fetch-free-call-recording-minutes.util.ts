import { isUndefined } from '@sniptt/guards';
import { getBillingSubscription } from 'twenty-sdk/billing';
import { kv } from 'twenty-sdk/logic-function';

import { getFreeCallRecordingAllowance } from 'src/logic-functions/domain/get-free-call-recording-allowance.util';
import { type FreeCallRecordingAllowance } from 'src/logic-functions/types/free-call-recording-allowance.type';
import { parseUsedFreeCallRecordingMinutes } from 'src/logic-functions/utils/parse-used-free-call-recording-minutes.util';

type FreeCallRecordingMinutes = {
  allowance: FreeCallRecordingAllowance;
  usedMinutes: number;
};

export const fetchFreeCallRecordingMinutes = async (): Promise<
  FreeCallRecordingMinutes | undefined
> => {
  const allowance = getFreeCallRecordingAllowance({
    subscription: await getBillingSubscription(),
    now: new Date(),
  });

  if (isUndefined(allowance)) {
    return undefined;
  }

  return {
    allowance,
    usedMinutes: parseUsedFreeCallRecordingMinutes(
      await kv.get(allowance.usedMinutesKey, { scope: 'WORKSPACE' }),
    ),
  };
};
