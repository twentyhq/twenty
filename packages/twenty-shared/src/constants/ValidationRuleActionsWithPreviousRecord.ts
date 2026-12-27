import { type ValidationRuleDatabaseEventAction } from '@/types/ValidationRuleDatabaseEventAction';

export const VALIDATION_RULE_ACTIONS_WITH_PREVIOUS_RECORD: ValidationRuleDatabaseEventAction[] =
  ['updated', 'upserted', 'restored'];
