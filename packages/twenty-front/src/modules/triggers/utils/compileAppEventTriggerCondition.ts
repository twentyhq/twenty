import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { type ExpressionCompilationResult } from 'twenty-shared/types';
import { compileValidationRuleExpression } from 'twenty-shared/utils';

export const compileAppEventTriggerCondition = ({
  expression,
}: {
  expression: string;
}): ExpressionCompilationResult =>
  compileValidationRuleExpression({
    expression,
    fields: [],
    variableRootNames: [EXPRESSION_EVENT_VARIABLE_NAME],
  });
