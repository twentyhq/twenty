import { type ValidationRuleEvaluationResult } from '@/types/ValidationRuleEvaluationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { createExpressionEvaluator } from '@/utils/expression/createExpressionEvaluator';
import { toValidationRuleEvaluationResult } from '@/utils/validation-rule/toValidationRuleEvaluationResult';

type ValidationRuleEvaluator = (params: {
  record: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
  now: string;
}) => ValidationRuleEvaluationResult;

export const createValidationRuleEvaluator = ({
  expression,
  fields,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
}): ValidationRuleEvaluator => {
  const evaluateExpression = createExpressionEvaluator({ expression, fields });

  return (params) =>
    toValidationRuleEvaluationResult(evaluateExpression(params));
};
