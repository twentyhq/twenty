import { Parser, type ParserOptions } from 'expr-eval-fork';

import { type ExpressionNodeParseResult } from '@/expression/types/ExpressionNodeParseResult';
import { toExpressionNodeParseResult } from '@/expression/utils/internal/toExpressionNodeParseResult';
import { getExpressionSyntaxError } from '@/utils/expression/getExpressionSyntaxError';

// For a format the shared parser no longer reads, such as an upgrade command's legacy rules
export const parseExpressionNodeWithParser = ({
  expression,
  parserOptions,
  consts,
  functions,
}: {
  expression: string;
  parserOptions: ParserOptions;
  consts: Record<string, unknown>;
  functions: Record<string, unknown>;
}): ExpressionNodeParseResult => {
  const parser = new Parser(parserOptions);

  parser.consts = consts;
  parser.functions = functions;

  try {
    return toExpressionNodeParseResult(parser.parse(expression).tokens);
  } catch (error) {
    return {
      isValid: false,
      ...getExpressionSyntaxError({ expression, error }),
    };
  }
};
