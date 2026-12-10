import { type CallParticipantRecord } from 'src/logic-functions/types/call-participant-record.type';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

export const computeAlloCallParticipantId = ({
  alloCallId,
  role,
}: {
  alloCallId: string;
  role: CallParticipantRecord['role'];
}): string => computeAlloRecordId(`call-participant:${alloCallId}:${role}`);
