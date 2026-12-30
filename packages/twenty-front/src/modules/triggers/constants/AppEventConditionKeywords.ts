import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from 'twenty-shared/constants';

import { VALIDATION_RULE_KEYWORDS } from '@/validation-rules/constants/ValidationRuleKeywords';

// An app event has no previous record to compare with
export const APP_EVENT_CONDITION_KEYWORDS = VALIDATION_RULE_KEYWORDS.filter(
  ({ name }) => name !== EXPRESSION_PREVIOUS_VARIABLE_NAME,
);
