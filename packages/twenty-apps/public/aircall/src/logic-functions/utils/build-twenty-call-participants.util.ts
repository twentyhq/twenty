import { isNonEmptyString } from '@sniptt/guards';

import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type TwentyCallParticipant } from 'src/logic-functions/types/twenty-call-participant.type';
import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

// The +digits form that Twenty uses to compare phone handles
const buildPhoneHandle = (phoneNumber: string | null): string | null => {
  const digits = getPhoneDigits(phoneNumber);

  return isNonEmptyString(digits) ? `+${digits}` : null;
};

export const buildTwentyCallParticipants = ({
  call,
  callId,
  personId,
  workspaceMemberId,
}: {
  call: Pick<
    AircallCall,
    | 'id'
    | 'direction'
    | 'externalNumber'
    | 'externalName'
    | 'lineNumber'
    | 'lineName'
    | 'teammateName'
  >;
  callId: string;
  personId: string | null;
  workspaceMemberId: string | null;
}): TwentyCallParticipant[] => {
  const isInbound = call.direction === 'INBOUND';

  return [
    {
      id: computeAircallRecordId(`call-participant:${call.id}:external`),
      callId,
      role: isInbound ? 'FROM' : 'TO',
      handle: buildPhoneHandle(call.externalNumber),
      displayName: call.externalName,
      personId,
      workspaceMemberId: null,
    },
    {
      id: computeAircallRecordId(`call-participant:${call.id}:teammate`),
      callId,
      role: isInbound ? 'TO' : 'FROM',
      handle: buildPhoneHandle(call.lineNumber),
      displayName: call.teammateName ?? call.lineName,
      personId: null,
      workspaceMemberId,
    },
  ];
};
