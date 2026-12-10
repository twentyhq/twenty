import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { getAlloCallDirection } from 'src/logic-functions/utils/get-allo-call-direction.util';

export const getAlloCallExternalParty = (
  call: Pick<
    AlloCallCompletedEvent,
    'type' | 'fromNumber' | 'fromName' | 'toNumber' | 'toName'
  >,
): { number: string | null; name: string | null } =>
  getAlloCallDirection(call) === 'OUTBOUND'
    ? { number: call.toNumber, name: call.toName }
    : { number: call.fromNumber, name: call.fromName };
