import { type ExpressionNodeParseResult } from '@/expression/types/ExpressionNodeParseResult';
import { toExpressionNodeParseResult } from '@/expression/utils/internal/toExpressionNodeParseResult';
import { getExpressionSyntaxError } from '@/utils/expression/getExpressionSyntaxError';
import { parseExpression } from '@/utils/expression/parseExpression';

export const parseExpressionNode = (
  expression: string,
): ExpressionNodeParseResult => {
  try {
    return toExpressionNodeParseResult(parseExpression(expression).tokens);
  } catch (error) {
    return {
      isValid: false,
      ...getExpressionSyntaxError({ expression, error }),
    };
  }
};
