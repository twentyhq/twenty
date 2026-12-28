import { type ValidationRuleDatabaseEventAction } from '@/types/ValidationRuleDatabaseEventAction';

export const DATABASE_EVENT_ACTIONS_WITH_PREVIOUS_RECORD: ValidationRuleDatabaseEventAction[] =
  ['updated', 'upserted', 'restored'];
