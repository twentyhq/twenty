import { expressionEvaluationNow } from '@/utils/expression/internal/expressionEvaluationNow';

export const runWithExpressionNow = <TResult>({
  now,
  run,
}: {
  now: string;
  run: () => TResult;
}): TResult => {
  const previousNow = expressionEvaluationNow.current;

  expressionEvaluationNow.current = now;

  try {
    return run();
  } finally {
    expressionEvaluationNow.current = previousNow;
  }
};
