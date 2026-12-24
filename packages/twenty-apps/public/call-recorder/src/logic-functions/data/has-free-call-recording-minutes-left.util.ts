import { isDefined } from 'twenty-sdk/utils';

import { fetchFreeCallRecordingMinutes } from 'src/logic-functions/data/fetch-free-call-recording-minutes.util';

export const hasFreeCallRecordingMinutesLeft = async (): Promise<boolean> => {
  const freeCallRecordingMinutes = await fetchFreeCallRecordingMinutes();

  return (
    isDefined(freeCallRecordingMinutes) &&
    freeCallRecordingMinutes.usedMinutes <
      freeCallRecordingMinutes.allowance.freeMinutes
  );
};
