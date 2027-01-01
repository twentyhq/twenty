import { type ValidationRuleEvaluationResult } from '@/types/ValidationRuleEvaluationResult';
import { evaluateExpression } from '@/utils/expression/evaluateExpression';
import { toValidationRuleEvaluationResult } from '@/utils/validation-rule/toValidationRuleEvaluationResult';

export const evaluateValidationRuleExpression = (
  params: Parameters<typeof evaluateExpression>[0],
): ValidationRuleEvaluationResult =>
  toValidationRuleEvaluationResult(evaluateExpression(params));
