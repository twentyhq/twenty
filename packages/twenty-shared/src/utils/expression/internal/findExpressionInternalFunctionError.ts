import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { getExpressionNodeChildren } from '@/expression/utils/internal/getExpressionNodeChildren';
import { type ExpressionErrorCode } from '@/types/ExpressionErrorCode';
import { type ExpressionErrorParams } from '@/types/ExpressionErrorParams';
import { isExpressionInternalFunctionName } from '@/utils/expression/internal/isExpressionInternalFunctionName';
import { isDefined } from '@/utils/validation/isDefined';

type ExpressionInternalFunctionError = {
  errorMessage: string;
  errorCode: ExpressionErrorCode;
  errorParams: ExpressionErrorParams;
};

const findInternalFunctionName = (node: ExpressionNode): string | undefined =>
  node.type === 'FUNCTION_CALL' &&
  isExpressionInternalFunctionName(node.functionName)
    ? node.functionName
    : getExpressionNodeChildren(node)
        .map(findInternalFunctionName)
        .find(isDefined);

// Reported as a name no function carries, which is what an internal function is to whoever writes an expression
export const findExpressionInternalFunctionError = (
  node: ExpressionNode,
): ExpressionInternalFunctionError | undefined => {
  const functionName = findInternalFunctionName(node);

  return isDefined(functionName)
    ? {
        errorMessage: `Unknown field "${functionName}"`,
        errorCode: 'UNKNOWN_FIELD',
        errorParams: { fieldName: functionName },
      }
    : undefined;
};
