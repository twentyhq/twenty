import { isExpressionPrefixFunctionName } from '@/expression/utils/internal/isExpressionPrefixFunctionName';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { getExpressionNodeChildren } from '@/expression/utils/internal/getExpressionNodeChildren';
import { expressionParser } from '@/utils/expression/expressionParser';

const listOwnPaths = (node: ExpressionNode): string[] => {
  if (node.type === 'VARIABLE') {
    return [node.path];
  }

  if (
    node.type === 'FUNCTION_CALL' &&
    !isExpressionPrefixFunctionName(node.functionName)
  ) {
    return [node.functionName];
  }

  return [];
};

export const listNamedExpressionNodePaths = (
  node: ExpressionNode,
): string[] => {
  const childPaths = getExpressionNodeChildren(node).flatMap(
    listNamedExpressionNodePaths,
  );

  return [...new Set([...listOwnPaths(node), ...childPaths])].filter(
    (path) =>
      !Object.prototype.hasOwnProperty.call(expressionParser.functions, path),
  );
};
