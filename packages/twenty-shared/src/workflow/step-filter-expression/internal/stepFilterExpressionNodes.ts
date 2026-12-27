import { isBoolean } from '@sniptt/guards';

import { type ExpressionComparisonOperator } from '@/expression/types/ExpressionComparisonOperator';
import { type ExpressionLogicalOperator } from '@/expression/types/ExpressionLogicalOperator';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionFunctionName } from '@/types/ExpressionFunctionName';
import { type ExpressionInternalFunctionName } from '@/types/ExpressionInternalFunctionName';

export const toLiteralNode = (
  value: string | number | boolean,
): ExpressionNode => ({ type: 'LITERAL', value });

const isBooleanLiteral = (node: ExpressionNode, value: boolean) =>
  node.type === 'LITERAL' && node.value === value;

export const toFunctionCallNode = (
  functionName: ExpressionFunctionName | ExpressionInternalFunctionName,
  ...functionArguments: ExpressionNode[]
): ExpressionNode => ({
  type: 'FUNCTION_CALL',
  functionName,
  arguments: functionArguments,
});

export const toComparisonNode = (
  left: ExpressionNode,
  operator: ExpressionComparisonOperator,
  right: ExpressionNode,
): ExpressionNode => ({ type: 'COMPARISON', operator, left, right });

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

// A constant child either decides the group or drops out of it
export const toGroupNode = (
  logicalOperator: ExpressionLogicalOperator,
  children: ExpressionNode[],
): ExpressionNode => {
  const neutralValue = logicalOperator === 'AND';

  if (children.some((child) => isBooleanLiteral(child, !neutralValue))) {
    return toLiteralNode(!neutralValue);
  }

  const decidingChildren = children.filter(
    (child) => !isBooleanLiteral(child, neutralValue),
  );
  const [firstChild] = decidingChildren;

  if (firstChild === undefined) {
    return toLiteralNode(neutralValue);
  }

  return decidingChildren.length === 1
    ? firstChild
    : { type: 'GROUP', logicalOperator, children: decidingChildren };
};

export const toInListNode = (
  value: ExpressionNode,
  items: string[],
): ExpressionNode => {
  const [firstItem] = items;

  if (firstItem === undefined) {
    return toLiteralNode(false);
  }

  return items.length === 1
    ? toComparisonNode(value, 'EQUAL', toLiteralNode(firstItem))
    : {
        type: 'IN',
        value,
        list: { type: 'LIST', items: items.map(toLiteralNode) },
      };
};
