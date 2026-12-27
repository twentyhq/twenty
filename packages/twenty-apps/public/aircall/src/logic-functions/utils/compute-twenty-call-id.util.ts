import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';

export const computeTwentyCallId = (aircallCallId: string): string =>
  computeAircallRecordId(`call:${aircallCallId}`);
