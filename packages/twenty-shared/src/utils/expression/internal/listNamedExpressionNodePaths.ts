import { isExpressionPrefixFunctionName } from '@/expression/utils/internal/isExpressionPrefixFunctionName';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { getExpressionNodeChildren } from '@/expression/utils/internal/getExpressionNodeChildren';
import { expressionParser } from '@/utils/expression/expressionParser';

// The names the parser reports as variables: every path it reads, and a called name it knows no function for
export const listNamedExpressionNodePaths = (
  node: ExpressionNode,
): string[] => {
  const childPaths = getExpressionNodeChildren(node).flatMap(
    listNamedExpressionNodePaths,
  );

  const ownPaths =
    node.type === 'VARIABLE'
      ? [node.path]
      : node.type === 'FUNCTION_CALL' &&
          !isExpressionPrefixFunctionName(node.functionName)
        ? [node.functionName]
        : [];

  return [...new Set([...ownPaths, ...childPaths])].filter(
    (path) =>
      !Object.prototype.hasOwnProperty.call(expressionParser.functions, path),
  );
};
