import { type ValidationRuleDatabaseEventAction } from '@/types/ValidationRuleDatabaseEventAction';

// A deleted record is read as it was before the deletion
export const VALIDATION_RULE_ACTIONS_READING_BEFORE_SNAPSHOT: ValidationRuleDatabaseEventAction[] =
  ['deleted', 'destroyed'];
