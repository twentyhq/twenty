import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallDirection } from 'src/logic-functions/types/call-sync-fields.type';

export const getAlloCallDirection = (
  call: Pick<AlloCallCompletedEvent, 'type'>,
): CallDirection => (call.type === 'OUTBOUND' ? 'OUTBOUND' : 'INBOUND');
