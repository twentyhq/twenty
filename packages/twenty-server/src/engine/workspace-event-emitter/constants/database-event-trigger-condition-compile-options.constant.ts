import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';

// What a trigger condition can read beyond the record's own fields
export const DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS = {
  variableRootNames: [EXPRESSION_EVENT_VARIABLE_NAME],
  shouldAllowPreviousRelationId: true,
};
