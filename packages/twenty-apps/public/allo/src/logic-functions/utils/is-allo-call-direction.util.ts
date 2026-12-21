import { type CallDirection } from 'src/logic-functions/types/call-sync-fields.type';

export const isAlloCallDirection = (
  value: string | null,
): value is CallDirection => value === 'INBOUND' || value === 'OUTBOUND';
