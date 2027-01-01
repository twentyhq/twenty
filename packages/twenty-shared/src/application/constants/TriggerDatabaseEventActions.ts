import { type ValidationRuleDatabaseEventAction } from '@/types/ValidationRuleDatabaseEventAction';

export const TRIGGER_DATABASE_EVENT_ACTIONS = [
  'created',
  'updated',
  'upserted',
  'deleted',
  'destroyed',
  'restored',
] as const satisfies ValidationRuleDatabaseEventAction[];
