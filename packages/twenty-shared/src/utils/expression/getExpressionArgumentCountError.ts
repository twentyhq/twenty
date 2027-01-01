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

const findExpressionFunction = (functionName: string) => {
  if (isExpressionFunctionName(functionName)) {
    return EXPRESSION_FUNCTIONS[functionName];
  }

  if (isExpressionInternalFunctionName(functionName)) {
    return EXPRESSION_INTERNAL_FUNCTIONS[functionName];
  }

  return undefined;
};

type ExpressionFunctionDefinition = NonNullable<
  ReturnType<typeof findExpressionFunction>
>;

const printExpectedArgumentCount = ({
  minimumArgumentCount,
  maximumArgumentCount,
}: Pick<
  ExpressionFunctionDefinition,
  'minimumArgumentCount' | 'maximumArgumentCount'
>): string => {
  if (minimumArgumentCount === maximumArgumentCount) {
    return `${minimumArgumentCount}`;
  }

  if (!Number.isFinite(maximumArgumentCount)) {
    return `at least ${minimumArgumentCount}`;
  }

  return `${minimumArgumentCount} to ${maximumArgumentCount}`;
};

const getFunctionCallArgumentCountError = ({
  functionName,
  argumentCount,
}: {
  functionName: string;
  argumentCount: number;
}): ArgumentCountError | undefined => {
  const expressionFunction = findExpressionFunction(functionName);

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

  const expectedArgumentCount = printExpectedArgumentCount({
    minimumArgumentCount,
    maximumArgumentCount,
  });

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
