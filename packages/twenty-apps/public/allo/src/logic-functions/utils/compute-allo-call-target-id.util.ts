import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

export const computeAlloCallTargetId = ({
  alloCallId,
  personId,
}: {
  alloCallId: string;
  personId: string;
}): string => computeAlloRecordId(`call-target:${alloCallId}:${personId}`);
