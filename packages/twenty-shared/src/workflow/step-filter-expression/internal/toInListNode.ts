import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { toComparisonNode } from '@/workflow/step-filter-expression/internal/toComparisonNode';
import { toLiteralNode } from '@/workflow/step-filter-expression/internal/toLiteralNode';
import { isDefined } from '@/utils/validation/isDefined';

export const toInListNode = ({
  value,
  items,
}: {
  value: ExpressionNode;
  items: string[];
}): ExpressionNode => {
  const [firstItem] = items;

  if (!isDefined(firstItem)) {
    return toLiteralNode(false);
  }

  if (items.length === 1) {
    return toComparisonNode({
      left: value,
      operator: 'EQUAL',
      right: toLiteralNode(firstItem),
    });
  }

  return {
    type: 'IN',
    value,
    list: { type: 'LIST', items: items.map(toLiteralNode) },
  };
};
