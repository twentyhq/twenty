import { type ExpressionEvaluationResult } from '@/types/ExpressionEvaluationResult';
import { type ValidationRuleEvaluationResult } from '@/types/ValidationRuleEvaluationResult';

export const toValidationRuleEvaluationResult = (
  evaluation: ExpressionEvaluationResult,
): ValidationRuleEvaluationResult => {
  if (evaluation.status === 'errored') {
    return evaluation;
  }

  if (typeof evaluation.value !== 'boolean') {
    return {
      status: 'errored',
      errorMessage: 'Expression did not return true or false',
      errorCode: 'NON_BOOLEAN_RESULT',
    };
  }

  return evaluation.value ? { status: 'passed' } : { status: 'failed' };
};
