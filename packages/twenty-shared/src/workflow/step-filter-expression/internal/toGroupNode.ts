import { type ExpressionLogicalOperator } from '@/expression/types/ExpressionLogicalOperator';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { toLiteralNode } from '@/workflow/step-filter-expression/internal/toLiteralNode';
import { isDefined } from '@/utils/validation/isDefined';

const isBooleanLiteral = ({
  node,
  value,
}: {
  node: ExpressionNode;
  value: boolean;
}) => node.type === 'LITERAL' && node.value === value;

export const toGroupNode = ({
  logicalOperator,
  children,
}: {
  logicalOperator: ExpressionLogicalOperator;
  children: ExpressionNode[];
}): ExpressionNode => {
  const neutralValue = logicalOperator === 'AND';

  if (
    children.some((node) => isBooleanLiteral({ node, value: !neutralValue }))
  ) {
    return toLiteralNode(!neutralValue);
  }

  const decidingChildren = children.filter(
    (node) => !isBooleanLiteral({ node, value: neutralValue }),
  );
  const [firstChild] = decidingChildren;

  if (!isDefined(firstChild)) {
    return toLiteralNode(neutralValue);
  }

  if (decidingChildren.length === 1) {
    return firstChild;
  }

  return { type: 'GROUP', logicalOperator, children: decidingChildren };
};
