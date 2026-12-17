import { isUndefined } from '@sniptt/guards';
import { getBillingSubscription } from 'twenty-sdk/billing';
import { kv } from 'twenty-sdk/logic-function';

import { computeAvailableFreeCallRecordingMinutes } from 'src/logic-functions/domain/compute-available-free-call-recording-minutes.util';
import { getFreeCallRecordingAllowance } from 'src/logic-functions/domain/get-free-call-recording-allowance.util';
import { parseUsedFreeCallRecordingMinutes } from 'src/logic-functions/utils/parse-used-free-call-recording-minutes.util';

// Read then write, not atomic: two recordings ending together can both use the last free minutes
export const consumeFreeCallRecordingMinutes = async (
  minutes: number,
): Promise<number> => {
  const allowance = getFreeCallRecordingAllowance({
    subscription: await getBillingSubscription(),
    now: new Date(),
  });

  if (isUndefined(allowance)) {
    return 0;
  }

  const usedMinutes = parseUsedFreeCallRecordingMinutes(
    await kv.get(allowance.usedMinutesKey, { scope: 'WORKSPACE' }),
  );

  const freeMinutes = computeAvailableFreeCallRecordingMinutes({
    minutes,
    freeMinutes: allowance.freeMinutes,
    usedMinutes,
  });

  if (freeMinutes > 0) {
    await kv.set(allowance.usedMinutesKey, usedMinutes + freeMinutes, {
      scope: 'WORKSPACE',
    });
  }

  return freeMinutes;
};
