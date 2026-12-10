import { isNonEmptyString } from '@sniptt/guards';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallParticipantRecord } from 'src/logic-functions/types/call-sync-fields.type';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

// Same +digits form as the server's canonicalizePersonHandle, so handles match people
const normalizePhoneHandle = (phoneNumber: string | null): string | null => {
  const digits = getPhoneDigits(phoneNumber);

  return isNonEmptyString(digits) ? `+${digits}` : null;
};

export const buildAlloCallParticipants = ({
  call,
  callId,
  personId,
  workspaceMemberId,
}: {
  call: Pick<
    AlloCallCompletedEvent,
    'id' | 'type' | 'fromNumber' | 'fromName' | 'toNumber' | 'toName'
  >;
  callId: string;
  personId: string | null;
  workspaceMemberId: string | null;
}): CallParticipantRecord[] => {
  const externalSide = { personId, workspaceMemberId: null };
  const teammateSide = { personId: null, workspaceMemberId };
  const isOutbound = call.type === 'OUTBOUND';

  return [
    {
      id: computeAlloRecordId(`call-participant:${call.id}:FROM`),
      callId,
      role: 'FROM',
      handle: normalizePhoneHandle(call.fromNumber),
      displayName: call.fromName,
      ...(isOutbound ? teammateSide : externalSide),
    },
    {
      id: computeAlloRecordId(`call-participant:${call.id}:TO`),
      callId,
      role: 'TO',
      handle: normalizePhoneHandle(call.toNumber),
      displayName: call.toName,
      ...(isOutbound ? externalSide : teammateSide),
    },
  ];
};
