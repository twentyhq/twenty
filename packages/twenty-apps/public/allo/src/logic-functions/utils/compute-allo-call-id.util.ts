import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

export const computeAlloCallId = (alloCallId: string): string =>
  computeAlloRecordId(`call:${alloCallId}`);
