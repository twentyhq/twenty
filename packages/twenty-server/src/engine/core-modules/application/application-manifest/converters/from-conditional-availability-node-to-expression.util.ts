import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { printStoredExpressionTree } from 'twenty-shared/utils';

export const fromConditionalAvailabilityNodeToExpression = ({
  node,
  fields = [],
}: {
  node: ConditionalEvaluationNode | null;
  fields?: ExpressionFieldDescriptor[];
}): string | undefined => printStoredExpressionTree({ tree: node, fields });
