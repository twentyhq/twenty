import { isUndefined } from '@sniptt/guards';

import { fetchFreeCallRecordingMinutes } from 'src/logic-functions/data/fetch-free-call-recording-minutes.util';

export const hasFreeCallRecordingMinutesLeft = async (): Promise<boolean> => {
  const freeCallRecordingMinutes = await fetchFreeCallRecordingMinutes();

  return (
    !isUndefined(freeCallRecordingMinutes) &&
    freeCallRecordingMinutes.usedMinutes <
      freeCallRecordingMinutes.allowance.freeMinutes
  );
};
