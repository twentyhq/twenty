import { type ExpressionEvaluationResult } from '@/types/ExpressionEvaluationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { createExpressionNodeEvaluator } from '@/utils/expression/createExpressionNodeEvaluator';
import { parseExpressionNode } from '@/utils/expression/parseExpressionNode';

// To evaluate one expression many times, parse it once and use createExpressionNodeEvaluator
export const evaluateExpression = ({
  expression,
  fields,
  record,
  previousRecord,
  now,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
  record: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
  now: string;
}): ExpressionEvaluationResult => {
  const parsing = parseExpressionNode(expression);

  if (!parsing.isValid) {
    const { errorMessage, errorCode } = parsing;

    return { status: 'errored', errorMessage, errorCode };
  }

  return createExpressionNodeEvaluator({ node: parsing.node, fields })({
    record,
    previousRecord,
    now,
  });
};
