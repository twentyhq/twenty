import { EXPRESSION_PREFIX_FUNCTION_NAMES } from '@/expression/constants/ExpressionPrefixFunctionNames';

export const isExpressionPrefixFunctionName = (functionName: string) =>
  EXPRESSION_PREFIX_FUNCTION_NAMES.some(
    (prefixFunctionName) => prefixFunctionName === functionName,
  );
