import { CALL_DIRECTIONS } from 'src/constants/call-directions.constant';
import { type CallDirection } from 'src/logic-functions/types/call-sync-fields.type';

export const isAlloCallDirection = (
  value: string | null,
): value is CallDirection =>
  CALL_DIRECTIONS.some((direction) => direction === value);
