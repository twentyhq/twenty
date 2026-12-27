import { EXPRESSION_FUNCTIONS } from '@/constants/ExpressionFunctions';
import { EXPRESSION_INTERNAL_FUNCTIONS } from '@/constants/ExpressionInternalFunctions';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionErrorParams } from '@/types/ExpressionErrorParams';
import { getExpressionNodeChildren } from '@/expression/utils/internal/getExpressionNodeChildren';
import { isExpressionInternalFunctionName } from '@/utils/expression/internal/isExpressionInternalFunctionName';
import { isExpressionFunctionName } from '@/utils/expression/isExpressionFunctionName';
import { isDefined } from '@/utils/validation/isDefined';

type ArgumentCountError = {
  errorMessage: string;
  errorParams: ExpressionErrorParams;
};

const getFunctionCallArgumentCountError = ({
  functionName,
  argumentCount,
}: {
  functionName: string;
  argumentCount: number;
}): ArgumentCountError | undefined => {
  const expressionFunction = isExpressionFunctionName(functionName)
    ? EXPRESSION_FUNCTIONS[functionName]
    : isExpressionInternalFunctionName(functionName)
      ? EXPRESSION_INTERNAL_FUNCTIONS[functionName]
      : undefined;

  if (!isDefined(expressionFunction)) {
    return undefined;
  }

  const { minimumArgumentCount, maximumArgumentCount } = expressionFunction;

  if (
    argumentCount >= minimumArgumentCount &&
    argumentCount <= maximumArgumentCount
  ) {
    return undefined;
  }

  const expectedArgumentCount =
    minimumArgumentCount === maximumArgumentCount
      ? `${minimumArgumentCount}`
      : Number.isFinite(maximumArgumentCount)
        ? `${minimumArgumentCount} to ${maximumArgumentCount}`
        : `at least ${minimumArgumentCount}`;

  return {
    errorMessage: `${functionName} takes ${expectedArgumentCount} argument(s), but got ${argumentCount}`,
    errorParams: {
      functionName,
      minimumArgumentCount,
      maximumArgumentCount,
      argumentCount,
    },
  };
};

export const getExpressionArgumentCountError = (
  node: ExpressionNode,
): ArgumentCountError | undefined => {
  for (const child of getExpressionNodeChildren(node)) {
    const childError = getExpressionArgumentCountError(child);

    if (isDefined(childError)) {
      return childError;
    }
  }

  return node.type === 'FUNCTION_CALL'
    ? getFunctionCallArgumentCountError({
        functionName: node.functionName,
        argumentCount: node.arguments.length,
      })
    : undefined;
};
