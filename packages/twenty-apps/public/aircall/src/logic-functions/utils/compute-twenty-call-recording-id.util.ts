import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';

export const computeTwentyCallRecordingId = (aircallCallId: string): string =>
  computeAircallRecordId(`call-recording:${aircallCallId}`);
