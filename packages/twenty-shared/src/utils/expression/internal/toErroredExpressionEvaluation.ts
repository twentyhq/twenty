import { type ExpressionEvaluationResult } from '@/types/ExpressionEvaluationResult';
import { CustomError } from '@/utils/errors/CustomError';

export const toErroredExpressionEvaluation = (
  error: unknown,
): Extract<ExpressionEvaluationResult, { status: 'errored' }> => {
  if (
    error instanceof CustomError &&
    (error.code === 'INVALID_DATE_UNIT' || error.code === 'INVALID_DATE_PART')
  ) {
    return {
      status: 'errored',
      errorMessage: error.message,
      errorCode: error.code,
    };
  }

  return {
    status: 'errored',
    errorMessage: error instanceof Error ? error.message : String(error),
  };
};
