import { EXPRESSION_FUNCTIONS } from '@/constants/ExpressionFunctions';
import { type ExpressionFunctionName } from '@/types/ExpressionFunctionName';

export const isExpressionFunctionName = (
  name: string,
): name is ExpressionFunctionName => name in EXPRESSION_FUNCTIONS;
