import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';

export const getAlloCallExternalParty = (
  call: Pick<
    AlloCallCompletedEvent,
    'type' | 'fromNumber' | 'fromName' | 'toNumber' | 'toName'
  >,
): { number: string | null; name: string | null } =>
  call.type === 'OUTBOUND'
    ? { number: call.toNumber, name: call.toName }
    : { number: call.fromNumber, name: call.fromName };
