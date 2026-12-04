import { type Parser } from 'expr-eval-fork';

import { type ExpressionNodeParseResult } from '@/expression/types/ExpressionNodeParseResult';
import { toExpressionNodeParseResult } from '@/expression/utils/internal/toExpressionNodeParseResult';
import { getExpressionSyntaxError } from '@/utils/expression/getExpressionSyntaxError';

// For a format the shared parser no longer reads, such as an upgrade command's legacy rules
export const parseExpressionNodeWithParser = ({
  expression,
  parser,
}: {
  expression: string;
  parser: Parser;
}): ExpressionNodeParseResult => {
  try {
    return toExpressionNodeParseResult(parser.parse(expression).tokens);
  } catch (error) {
    return {
      isValid: false,
      ...getExpressionSyntaxError({ expression, error }),
    };
  }
};
