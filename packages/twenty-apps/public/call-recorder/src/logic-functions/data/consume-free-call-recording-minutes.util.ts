import { isUndefined } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { fetchFreeCallRecordingMinutes } from 'src/logic-functions/data/fetch-free-call-recording-minutes.util';
import { computeAvailableFreeCallRecordingMinutes } from 'src/logic-functions/domain/compute-available-free-call-recording-minutes.util';

// Read then write, not atomic: two recordings ending together can both use the last free minutes
export const consumeFreeCallRecordingMinutes = async (
  minutes: number,
): Promise<number> => {
  const freeCallRecordingMinutes = await fetchFreeCallRecordingMinutes();

  if (isUndefined(freeCallRecordingMinutes)) {
    return 0;
  }

  const { allowance, usedMinutes } = freeCallRecordingMinutes;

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
