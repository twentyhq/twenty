import { DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS } from 'twenty-shared/constants';
import {
  type ExpressionCompilationResult,
  type ExpressionFieldDescriptor,
} from 'twenty-shared/types';
import { compileValidationRuleExpression } from 'twenty-shared/utils';

export const compileRecordTriggerCondition = ({
  expression,
  fields,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
}): ExpressionCompilationResult =>
  compileValidationRuleExpression({
    expression,
    fields,
    ...DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS,
  });
