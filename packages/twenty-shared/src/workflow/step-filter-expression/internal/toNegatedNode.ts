import { isBoolean } from '@sniptt/guards';

import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { toLiteralNode } from '@/workflow/step-filter-expression/internal/toLiteralNode';

export const toNegatedNode = (node: ExpressionNode): ExpressionNode => {
  if (node.type === 'LITERAL' && isBoolean(node.value)) {
    return toLiteralNode(!node.value);
  }

  if (node.type === 'NOT') {
    return node.child;
  }

  if (node.type === 'COMPARISON' && node.operator === 'EQUAL') {
    return { ...node, operator: 'NOT_EQUAL' };
  }

  return { type: 'NOT', child: node };
};
