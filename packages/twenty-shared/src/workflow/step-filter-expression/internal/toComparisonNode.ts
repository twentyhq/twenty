import { type ExpressionComparisonOperator } from '@/expression/types/ExpressionComparisonOperator';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';

export const toComparisonNode = ({
  left,
  operator,
  right,
}: {
  left: ExpressionNode;
  operator: ExpressionComparisonOperator;
  right: ExpressionNode;
}): ExpressionNode => ({ type: 'COMPARISON', operator, left, right });
