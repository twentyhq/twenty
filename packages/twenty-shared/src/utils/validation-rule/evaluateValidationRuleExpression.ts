import { type ValidationRuleEvaluationResult } from '@/types/ValidationRuleEvaluationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { createValidationRuleEvaluator } from '@/utils/validation-rule/createValidationRuleEvaluator';

export const evaluateValidationRuleExpression = ({
  expression,
  record,
  previousRecord,
  fields,
  now,
}: {
  expression: string;
  record: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
  fields: ExpressionFieldDescriptor[];
  now: string;
}): ValidationRuleEvaluationResult =>
  createValidationRuleEvaluator({ expression, fields })({
    record,
    previousRecord,
    now,
  });
