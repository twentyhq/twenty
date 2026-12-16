import { ALLO_EXTERNAL_PARTY_ROLE_BY_CALL_DIRECTION } from 'src/constants/allo-external-party-role-by-call-direction.constant';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallParticipantRecord } from 'src/logic-functions/types/call-sync-fields.type';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { getAlloCallDirection } from 'src/logic-functions/utils/get-allo-call-direction.util';
import { normalizePhoneHandle } from 'src/logic-functions/utils/normalize-phone-handle.util';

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
  const externalPartyRole =
    ALLO_EXTERNAL_PARTY_ROLE_BY_CALL_DIRECTION[getAlloCallDirection(call)];

  return [
    {
      id: computeAlloRecordId(`call-participant:${call.id}:FROM`),
      callId,
      role: 'FROM',
      handle: normalizePhoneHandle(call.fromNumber),
      displayName: call.fromName,
      ...(externalPartyRole === 'FROM' ? externalSide : teammateSide),
    },
    {
      id: computeAlloRecordId(`call-participant:${call.id}:TO`),
      callId,
      role: 'TO',
      handle: normalizePhoneHandle(call.toNumber),
      displayName: call.toName,
      ...(externalPartyRole === 'TO' ? externalSide : teammateSide),
    },
  ];
};
