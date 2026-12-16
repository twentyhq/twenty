import {
  type CallDirection,
  type CallParticipantRecord,
} from 'src/logic-functions/types/call-sync-fields.type';

export const ALLO_EXTERNAL_PARTY_ROLE_BY_CALL_DIRECTION: Record<
  CallDirection,
  CallParticipantRecord['role']
> = {
  INBOUND: 'FROM',
  OUTBOUND: 'TO',
};
